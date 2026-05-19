from fastapi import APIRouter, Depends, HTTPException
from typing import Dict, List
from middleware.auth import verify_token
from services.gemini_service import gemini_service
from models.schemas import StockAnalysisResponse, StockAnalysisHistoryItem, ErrorResponse
from models.database import get_db, StockItem, StockMovement, StockAnalysisHistory
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, case
import logging
import json
from decimal import Decimal

router = APIRouter()
logger = logging.getLogger(__name__)

PRODUCT_TYPE_LABELS = {
    'HAMMADDE':   'Hammadde',
    'YARI_MAMUL': 'Yarı Mamul',
    'MAMUL':      'Mamul',
    'DIGER':      'Diğer',
}


@router.post(
    "/stock_analyze",
    response_model=StockAnalysisResponse,
    responses={
        401: {"model": ErrorResponse, "description": "Unauthorized"},
        500: {"model": ErrorResponse, "description": "Internal Server Error"}
    },
    summary="Stok Hareket Analizi",
    description="""
    Şirkete ait stok kalemlerini ve hareketlerini analiz eder.

    Bu endpoint:
    - Hammadde / Yarı Mamul / Mamul ayrımı yaparak analiz eder
    - Stok giriş/çıkış hareketlerine göre yorum üretir
    - Kritik stok seviyelerini tespit eder
    - Ürün tipi bazında öneri sunar
    - Yalnızca giriş yapan şirketin verilerini işler
    """
)
async def analyze_stock(
    token: Dict = Depends(verify_token),
    db: AsyncSession = Depends(get_db)
) -> StockAnalysisResponse:
    try:
        user_id = token.get('sub')
        company_id = token.get('https://koberp.com/companyId', 'default')
        logger.info(f"Stock analysis request | user={user_id} | company={company_id}")

        # ── 1. Şirkete ait aktif stok kalemleri ──────────────────────────
        stock_result = await db.execute(
            select(StockItem).where(
                StockItem.is_active == True,
                StockItem.company_id == company_id
            )
        )
        stock_items = stock_result.scalars().all()

        if not stock_items:
            raise HTTPException(
                status_code=404,
                detail="Bu şirkete ait stok kaydı bulunmuyor"
            )

        stock_item_ids = [item.id for item in stock_items]

        # ── 2. Son 90 günlük stok hareketleri ────────────────────────────
        movements_result = await db.execute(
            select(
                StockMovement.movement_type,
                StockMovement.quantity,
                StockMovement.movement_date,
                StockMovement.description,
                StockMovement.operator,
                StockItem.id.label('stock_id'),
                StockItem.name.label('product_name'),
                StockItem.type.label('category'),
                StockItem.product_type,
                StockItem.quantity.label('current_stock'),
                StockItem.unit_price,
                StockItem.unit,
                StockItem.min_stock_level,
                StockItem.max_stock_level,
            )
            .join(StockItem, StockMovement.stock_item_id == StockItem.id)
            .where(
                StockMovement.company_id == company_id,
                StockItem.id.in_(stock_item_ids)
            )
            .order_by(StockMovement.movement_date.desc())
            .limit(200)
        )
        movements_data = movements_result.all()

        # ── 3. Ürün bazlı hareket özeti ───────────────────────────────────
        summary_result = await db.execute(
            select(
                StockItem.name,
                StockItem.product_type,
                func.count(StockMovement.id).label('total_movements'),
                func.sum(
                    case((StockMovement.movement_type == 'GIRIS', StockMovement.quantity), else_=0)
                ).label('total_in'),
                func.sum(
                    case((StockMovement.movement_type == 'CIKIS', StockMovement.quantity), else_=0)
                ).label('total_out'),
                func.sum(
                    case((StockMovement.movement_type == 'SAYIM_DUZELTME', StockMovement.quantity), else_=0)
                ).label('total_adjustment'),
            )
            .join(StockItem, StockMovement.stock_item_id == StockItem.id)
            .where(
                StockMovement.company_id == company_id,
                StockItem.id.in_(stock_item_ids)
            )
            .group_by(StockItem.name, StockItem.product_type)
        )
        movements_summary = summary_result.all()

        # ── 4. Verini AI için formatla ────────────────────────────────────
        formatted_data = format_stock_data_for_ai(stock_items, movements_data, movements_summary)
        logger.info(
            f"Formatted data: {len(stock_items)} items, {len(movements_data)} movements | company={company_id}"
        )

        # ── 5. AI analizi ─────────────────────────────────────────────────
        analysis = gemini_service.analyze_stock_with_movements(formatted_data)
        logger.info("✅ Stock analysis completed")

        # ── 6. Özet metrikler & kayıt ────────────────────────────────────
        total_stock_value = sum(float(item.total_value or 0) for item in stock_items)
        critical_items = [
            item for item in stock_items
            if item.quantity is not None
            and item.min_stock_level is not None
            and float(item.quantity) <= item.min_stock_level
        ]

        analysis_record = StockAnalysisHistory(
            user_id=user_id,
            analysis_text=analysis,
            stock_count=len(stock_items),
            sales_count=len(movements_data),
            total_stock_value=Decimal(str(total_stock_value)),
            total_profit=Decimal('0'),
            critical_items_count=len(critical_items),
            low_stock_items=json.dumps([item.name for item in critical_items], ensure_ascii=False),
            analysis_summary=analysis[:500] if len(analysis) > 500 else analysis
        )
        db.add(analysis_record)
        await db.flush()
        logger.info(f"✅ Analysis record id={analysis_record.id}")

        return StockAnalysisResponse(
            analysis=analysis,
            stock_count=len(stock_items),
            sales_count=len(movements_data)
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Stock analysis error: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Stok analizi başarısız: {str(e)}"
        )


def format_stock_data_for_ai(stock_items, movements_data, movements_summary) -> str:
    """Stok ve hareket verilerini AI için metne çevirir."""

    # Ürün tipi etiketleri
    def pt_label(pt):
        return PRODUCT_TYPE_LABELS.get(pt or 'DIGER', 'Diğer')

    # Stok kalemlerini ürün tipine göre grupla
    groups: dict = {}
    for item in stock_items:
        pt = pt_label(item.product_type)
        groups.setdefault(pt, []).append(item)

    text = "# STOK VERİLERİ ANALİZİ\n\n"
    text += f"Toplam stok kalemi: {len(stock_items)}\n"
    text += f"Ürün tipleri: {', '.join(groups.keys())}\n\n"

    # ── BÖLÜM 1: Stok kalemlerini tipe göre listele ───────────────────
    text += "## 1. MEVCUT STOK DURUMU (Ürün Tipine Göre)\n\n"
    for pt_name, items in groups.items():
        text += f"### {pt_name} ({len(items)} kalem)\n"
        for item in items:
            stok_durumu = "KRİTİK" if (
                item.quantity is not None and item.min_stock_level is not None
                and float(item.quantity) <= item.min_stock_level
            ) else "Normal"
            text += (
                f"- **{item.name}** [{item.stock_code or '-'}]\n"
                f"  * Mevcut: {float(item.quantity or 0):.2f} {item.unit or ''}"
                f" | Min: {item.min_stock_level} / Max: {item.max_stock_level}"
                f" | Durum: {stok_durumu}\n"
                f"  * Birim fiyat: {float(item.unit_price or 0):.2f} TL"
                f" | Toplam değer: {float(item.total_value or 0):.2f} TL\n"
                f"  * Tedarikçi: {item.supplier or '-'}"
                f" | Konum: {item.location or '-'}\n"
            )
        text += "\n"

    # ── BÖLÜM 2: Ürün bazlı hareket özeti ────────────────────────────
    text += "## 2. ÜRÜN BAZLI STOK HAREKETİ ÖZETİ\n\n"
    if movements_summary:
        for s in movements_summary:
            total_in = float(s.total_in or 0)
            total_out = float(s.total_out or 0)
            adjustment = float(s.total_adjustment or 0)
            net = total_in - total_out + adjustment
            text += (
                f"- **{s.name}** ({pt_label(s.product_type)})\n"
                f"  * Toplam giriş: {total_in:.2f}"
                f" | Toplam çıkış: {total_out:.2f}"
                f" | Düzeltme: {adjustment:.2f}"
                f" | Net hareket: {net:+.2f}\n"
                f"  * Toplam hareket sayısı: {s.total_movements}\n"
            )
    else:
        text += "Henüz stok hareketi kaydı bulunmuyor.\n"
    text += "\n"

    # ── BÖLÜM 3: Son 20 hareket ───────────────────────────────────────
    text += "## 3. SON STOK HAREKETLERİ (En Yeni 20)\n\n"
    for m in movements_data[:20]:
        hareket_tipi = {
            'GIRIS': 'Giriş ▲',
            'CIKIS': 'Çıkış ▼',
            'SAYIM_DUZELTME': 'Sayım Düzeltme ⚖'
        }.get(m.movement_type, m.movement_type)
        text += (
            f"- **{m.product_name}** ({pt_label(m.product_type)}) — {hareket_tipi}\n"
            f"  * Miktar: {float(m.quantity or 0):.2f} {m.unit or ''}"
            f" | Tarih: {str(m.movement_date)[:16] if m.movement_date else '-'}\n"
            f"  * Operatör: {m.operator or '-'}"
            f" | Açıklama: {m.description or '-'}\n"
        )
    if len(movements_data) > 20:
        text += f"\n... ve {len(movements_data) - 20} adet daha hareket kaydı\n"
    text += "\n"

    return text


@router.get(
    "/stock_analyze/history",
    response_model=List[StockAnalysisHistoryItem],
    responses={
        401: {"model": ErrorResponse, "description": "Unauthorized"},
        500: {"model": ErrorResponse, "description": "Internal Server Error"}
    },
    summary="Stok Analiz Geçmişi",
    description="Giriş yapan kullanıcıya ait geçmiş stok analizlerini döner (en yeni 50 kayıt)."
)
async def get_analysis_history(
    token: Dict = Depends(verify_token),
    db: AsyncSession = Depends(get_db)
) -> List[StockAnalysisHistoryItem]:
    try:
        user_id = token.get('sub')
        logger.info(f"Analysis history request from user: {user_id}")

        result = await db.execute(
            select(StockAnalysisHistory)
            .where(StockAnalysisHistory.user_id == user_id)
            .order_by(StockAnalysisHistory.created_at.desc())
            .limit(50)
        )
        records = result.scalars().all()

        return [
            StockAnalysisHistoryItem(
                id=r.id,
                analysis_text=r.analysis_text,
                stock_count=r.stock_count,
                sales_count=r.sales_count,
                total_stock_value=float(r.total_stock_value) if r.total_stock_value else None,
                critical_items_count=r.critical_items_count or 0,
                low_stock_items=r.low_stock_items,
                analysis_summary=r.analysis_summary,
                created_at=r.created_at.isoformat() if r.created_at else ''
            )
            for r in records
        ]

    except Exception as e:
        logger.error(f"Analysis history error: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Analiz geçmişi alınamadı: {str(e)}")
