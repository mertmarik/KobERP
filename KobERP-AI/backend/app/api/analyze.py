from fastapi import APIRouter, UploadFile, File, Depends, HTTPException, Form
from sqlalchemy.ext.asyncio import AsyncSession
from middleware.auth import verify_token
from services.gemini_service import gemini_service
from config import settings
from models.schemas import DocumentAnalysisResponse, ErrorResponse
from models.database import get_db, DocumentAnalysis
from typing import Dict, Optional
from PIL import Image
from datetime import datetime
from decimal import Decimal
import io
import logging
import httpx
import time
import re

router = APIRouter()
logger = logging.getLogger(__name__)

# Allowed file extensions and MIME types
ALLOWED_EXTENSIONS = {'.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tiff', '.tif'}
ALLOWED_MIME_TYPES = {
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/bmp',
    'image/tiff'
}


@router.post(
    "/analyze",
    response_model=DocumentAnalysisResponse,
    responses={
        200: {
            "description": "Belge başarıyla analiz edildi",
            "model": DocumentAnalysisResponse
        },
        400: {
            "description": "Geçersiz dosya formatı veya içerik",
            "model": ErrorResponse
        },
        401: {
            "description": "Yetkisiz erişim - geçersiz veya eksik token",
            "model": ErrorResponse
        },
        500: {
            "description": "Sunucu hatası",
            "model": ErrorResponse
        }
    },
    summary="Muhasebe Belgesi Analizi",
    description="""
    Fatura, fiş veya muhasebe belgelerini analiz eder.
    
    **İki Yöntem Desteklenir:**
    1. **Dosya Yükleme**: `file` parametresi ile dosya yükleyin
    2. **URL'den İndirme**: `image_url` parametresi ile presigned URL gönderin
    
    **Nasıl Çalışır:**
    1. Belge Qwen3-VL vision modeline gönderilir
    2. Model görseli analiz ederek şu bilgileri çıkarır:
        - Tarih (dd/mm/yyyy formatında)
        - Firma adı
        - Toplam ücret (para birimi ile)
        - Vergi miktarı (para birimi ile)
    
    **Not:** Eğer belgede bir bilgi yoksa, ilgili alan null olarak dönecektir.
    
    **Desteklenen Formatlar:** JPG, PNG, GIF, BMP, TIFF
    
    **Yetkilendirme:** Bearer token (Auth0) gereklidir.
    """
)
async def analyze_document(
    token_payload: Dict = Depends(verify_token),
    db: AsyncSession = Depends(get_db),
    file: Optional[UploadFile] = File(None, description="Analiz edilecek belge dosyası"),
    image_url: Optional[str] = Form(None, description="Belge görselinin URL'si (presigned URL)")
) -> DocumentAnalysisResponse:
    """
    Analyze accounting document from file upload or URL
    
    This endpoint:
    1. Accepts either a file upload OR an image URL
    2. Validates and downloads/reads the image
    3. Sends image directly to Qwen3-VL vision model
    4. Returns structured financial information
    
    Requires valid Auth0 Bearer token.
    """
    
    try:
        start_time = time.time()
        file_contents = None
        file_name = None
        
        # Check that exactly one method is provided
        if file is None and image_url is None:
            raise HTTPException(
                status_code=400,
                detail="Lütfen bir dosya yükleyin veya image_url parametresi gönderin"
            )
        
        if file is not None and image_url is not None:
            raise HTTPException(
                status_code=400,
                detail="Hem dosya hem URL gönderilemez, birini seçin"
            )
        
        # Method 1: File Upload
        if file is not None:
            # Validate file type by extension
            file_extension = None
            if file.filename:
                file_extension = '.' + file.filename.rsplit('.', 1)[-1].lower()
                if file_extension not in ALLOWED_EXTENSIONS:
                    raise HTTPException(
                        status_code=400,
                        detail=f"Geçersiz dosya formatı. Desteklenen formatlar: {', '.join(ALLOWED_EXTENSIONS)}"
                    )
            
            # Validate content type
            if file.content_type not in ALLOWED_MIME_TYPES:
                raise HTTPException(
                    status_code=400,
                    detail=f"Geçersiz MIME tipi. Desteklenen tipler: {', '.join(ALLOWED_MIME_TYPES)}"
                )
            
            # Read file contents
            file_contents = await file.read()
            file_name = file.filename
            logger.info(f"Processing uploaded file: {file.filename} for user: {token_payload.get('sub', 'unknown')}")
        
        # Method 2: URL Download
        elif image_url is not None:
            try:
                logger.info(f"Downloading image from URL for user: {token_payload.get('sub', 'unknown')}")
                logger.info(f"Original URL: {image_url}")
                
                # Use URL as-is since we're running in Docker with proper networking
                download_url = image_url
                
                logger.info(f"Downloading from: {download_url}")
                
                async with httpx.AsyncClient(timeout=30.0, verify=False) as client:
                    response = await client.get(download_url)
                    response.raise_for_status()
                    file_contents = response.content
                    file_name = download_url.split('/')[-1].split('?')[0]  # Extract filename from URL
                    
                    # Validate content type from response
                    content_type = response.headers.get('content-type', '')
                    if not any(ct in content_type.lower() for ct in ['image/jpeg', 'image/png', 'image/gif', 'image/bmp', 'image/tiff']):
                        raise HTTPException(
                            status_code=400,
                            detail=f"URL geçersiz bir görsel döndürdü: {content_type}"
                        )
                
                logger.info(f"Successfully downloaded image, size: {len(file_contents)} bytes")
                
            except httpx.HTTPError as e:
                logger.error(f"Failed to download image from URL: {str(e)}")
                raise HTTPException(
                    status_code=400,
                    detail=f"URL'den görsel indirilemedi: {str(e)}"
                )
            except Exception as e:
                logger.error(f"Unexpected error downloading image: {str(e)}")
                raise HTTPException(
                    status_code=500,
                    detail=f"Görsel indirme hatası: {str(e)}"
                )
        
        # Validate file size (max 10MB)
        max_size = 10 * 1024 * 1024  # 10MB
        if len(file_contents) > max_size:
            raise HTTPException(
                status_code=400,
                detail="Dosya boyutu çok büyük (maksimum 10MB)"
            )
        
        # Check if valid image
        try:
            image = Image.open(io.BytesIO(file_contents))
            image.verify()
        except Exception:
            raise HTTPException(
                status_code=400,
                detail="Geçersiz görsel dosyası"
            )
        
        # Analyze with Gemini Vision
        try:
            logger.info("Using Gemini for document analysis")
            analysis_result = gemini_service.analyze_document_with_vision(file_contents)
            model_used = gemini_service.model_name
            
            # Log the raw analysis result
            logger.info(f"🔍 Raw analysis result: {analysis_result}")
                
            processing_time_ms = int((time.time() - start_time) * 1000)
            logger.info(f"Vision analysis successful (took {processing_time_ms}ms)")
        except Exception as e:
            logger.error(f"Gemini analysis failed: {str(e)}")
            
            # Save failed analysis to database
            try:
                logger.info("Saving failed analysis to database")
                failed_record = DocumentAnalysis(
                    user_id=token_payload.get('sub'),
                    user_email=token_payload.get('email'),
                    file_name=file_name,
                    file_url=image_url,
                    status='failed',
                    error_message=str(e),
                    model_used=gemini_service.model_name,
                    processing_time_ms=int((time.time() - start_time) * 1000)
                )
                db.add(failed_record)
                await db.commit()
                logger.info(f"✅ Failed analysis saved to database with ID: {failed_record.id}")
            except Exception as db_error:
                logger.error(f"❌ Failed to save error to database: {str(db_error)}", exc_info=True)
            
            raise HTTPException(
                status_code=500,
                detail=f"Belge analizi başarısız: {str(e)}"
            )
        
        # Parse and save to database
        try:
            # Extract currency and amount from ucret field
            ucret_value = None
            para_birimi = None
            if analysis_result.get('ucret'):
                ucret_str = analysis_result['ucret']
                logger.info(f"📊 Parsing ucret: '{ucret_str}'")
                # Try to extract number and currency (e.g., "125.50 TL" or "125,50 TL" or "84,240.00 EUR")
                match = re.search(r'([\d.,]+)\s*([A-Za-z]+)', ucret_str)
                if match:
                    try:
                        amount_str = match.group(1)
                        para_birimi = match.group(2)
                        
                        # Smart parsing: detect format based on position of comma and dot
                        if ',' in amount_str and '.' in amount_str:
                            # Both present - check which comes last
                            if amount_str.rindex('.') > amount_str.rindex(','):
                                # American format: 84,240.00 - remove commas
                                amount_str = amount_str.replace(',', '')
                            else:
                                # Turkish format: 84.240,00 - remove dots, replace comma with dot
                                amount_str = amount_str.replace('.', '').replace(',', '.')
                        elif ',' in amount_str:
                            # Only comma - Turkish format: 125,50
                            amount_str = amount_str.replace(',', '.')
                        # If only dot or no separator, leave as is (American format)
                        
                        ucret_value = Decimal(amount_str)
                        logger.info(f"✅ Parsed ucret: {ucret_value} {para_birimi}")
                    except Exception as e:
                        logger.error(f"❌ Failed to parse ucret: {e}")
                else:
                    logger.warning(f"⚠️ No match found for ucret pattern in: '{ucret_str}'")
            
            # Extract vergi amount
            vergi_value = None
            if analysis_result.get('vergi_miktari'):
                vergi_str = str(analysis_result['vergi_miktari'])
                logger.info(f"📊 Parsing vergi: '{vergi_str}'")
                match = re.search(r'([\d,.]+)', vergi_str)
                if match:
                    try:
                        amount_str = match.group(1)
                        
                        # Same smart parsing for vergi
                        if ',' in amount_str and '.' in amount_str:
                            if amount_str.rindex('.') > amount_str.rindex(','):
                                amount_str = amount_str.replace(',', '')
                            else:
                                amount_str = amount_str.replace('.', '').replace(',', '.')
                        elif ',' in amount_str:
                            amount_str = amount_str.replace(',', '.')
                        
                        vergi_value = Decimal(amount_str)
                        logger.info(f"✅ Parsed vergi: {vergi_value}")
                    except Exception as e:
                        logger.error(f"❌ Failed to parse vergi: {e}")
            
            # Parse date
            tarih_value = None
            if analysis_result.get('tarih'):
                try:
                    # Try to parse dd/mm/yyyy format
                    date_parts = analysis_result['tarih'].split('/')
                    if len(date_parts) == 3:
                        tarih_value = datetime.strptime(analysis_result['tarih'], '%d/%m/%Y').date()
                except:
                    pass
            
            # Create database record
            logger.info("Preparing database record for analysis result")
            logger.info(f"💾 Database values - ucret: {ucret_value}, para_birimi: {para_birimi}, vergi: {vergi_value}")
            db_record = DocumentAnalysis(
                user_id=token_payload.get('sub'),
                user_email=token_payload.get('email'),
                tarih=tarih_value,
                firma=analysis_result.get('firma'),
                ucret=ucret_value,
                para_birimi=para_birimi,
                vergi_miktari=vergi_value,
                raw_response=analysis_result.get('raw_response'),
                file_name=file_name,
                file_url=image_url,
                status='success',
                model_used=model_used,
                processing_time_ms=processing_time_ms
            )
            
            logger.info(f"Saving analysis to database - User: {token_payload.get('sub')}, Firma: {analysis_result.get('firma')}")
            db.add(db_record)
            await db.commit()
            await db.refresh(db_record)
            
            logger.info(f"✅ Analysis saved to database successfully with ID: {db_record.id}")
            logger.info(f"Database record: schema=erp, table=document_analyses, id={db_record.id}")
            
        except Exception as db_error:
            logger.error(f"❌ Failed to save to database: {str(db_error)}", exc_info=True)
            # Continue and return result even if DB save fails
        
        # Add debug info to response
        analysis_result['_debug'] = {
            'raw_ucret': analysis_result.get('ucret'),
            'parsed_ucret': float(ucret_value) if ucret_value else None,
            'parsed_para_birimi': para_birimi,
            'raw_vergi': analysis_result.get('vergi_miktari'),
            'parsed_vergi': float(vergi_value) if vergi_value else None
        }
        
        # Return structured response
        return DocumentAnalysisResponse(**analysis_result)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Unexpected error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Beklenmeyen bir hata oluştu: {str(e)}"
        )


@router.post(
    "/ticket-classify",
    summary="Servis Talebi AI Sınıflandırma",
    description="Servis talebinin konu ve açıklamasını analiz ederek kategori, öncelik ve özet önerisi döner."
)
async def classify_ticket(
    request: Dict = None,
    token_payload: Dict = Depends(verify_token)
):
    try:
        if not request:
            raise HTTPException(status_code=400, detail="Request body gereklidir")

        subject = request.get("subject", "")
        description = request.get("description", "")

        if not subject:
            raise HTTPException(status_code=400, detail="Konu (subject) alanı zorunludur")

        result = gemini_service.classify_service_ticket(subject, description)
        return result

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Ticket classification error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Sınıflandırma hatası: {str(e)}"
        )
