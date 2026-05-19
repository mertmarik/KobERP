from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List
from datetime import datetime


class DocumentAnalysisResponse(BaseModel):
    """Response model for document analysis"""
    
    tarih: Optional[str] = Field(
        None,
        description="İşlem tarihi (dd/mm/yyyy formatında)",
        example="15/11/2024"
    )
    firma: Optional[str] = Field(
        None,
        description="İşlemin yapıldığı firma/mağaza adı",
        example="Migros"
    )
    ucret: Optional[str] = Field(
        None,
        description="Toplam ödenen tutar (para birimi ile)",
        example="125.50 TL"
    )
    vergi_miktari: Optional[str] = Field(
        None,
        description="KDV/vergi tutarı (para birimi ile)",
        example="22.59 TL"
    )
    raw_response: Optional[str] = Field(
        None,
        description="Ham model yanıtı",
        example="Tarih: 15/11/2024\nFirma: Migros\nÜcret: 125.50 TL\nVergi Miktarı: 22.59 TL"
    )
    
    class Config:
        json_schema_extra = {
            "example": {
                "tarih": "15/11/2024",
                "firma": "Migros",
                "ucret": "125.50 TL",
                "vergi_miktari": "22.59 TL",
                "raw_response": "Tarih: 15/11/2024\nFirma: Migros\nÜcret: 125.50 TL\nVergi Miktarı: 22.59 TL"
            }
        }


class ErrorResponse(BaseModel):
    """Error response model"""
    
    detail: str = Field(
        ...,
        description="Hata mesajı",
        example="Authentication failed"
    )


class ChatRequest(BaseModel):
    """Request model for chatbot"""
    
    session_id: Optional[str] = Field(
        None,
        description="Sohbet oturumu ID'si (opsiyonel, yeni sohbet için boş bırakın)",
        example="550e8400-e29b-41d4-a716-446655440000"
    )
    question: str = Field(
        ...,
        description="Kullanıcının işletmesiyle ilgili sorusu",
        example="Stoğumu nasıl daha iyi yönetebilirim?",
        min_length=1,
        max_length=1000
    )
    conversation_history: Optional[list] = Field(
        None,
        description="Önceki konuşma geçmişi (opsiyonel)",
        example=[]
    )


class ChatResponse(BaseModel):
    """Response model for chatbot"""
    
    session_id: str = Field(
        ...,
        description="Sohbet oturumu ID'si",
        example="550e8400-e29b-41d4-a716-446655440000"
    )
    answer: str = Field(
        ...,
        description="KobERP Asistanı'nın yanıtı",
        example="Stok yönetimini geliştirmek için şunları öneriyorum:\n1. Düzenli sayım yapın\n2. Stok takip yazılımı kullanın\n3. Minimum-maksimum stok seviyeleri belirleyin"
    )
    
    class Config:
        json_schema_extra = {
            "example": {
                "session_id": "550e8400-e29b-41d4-a716-446655440000",
                "answer": "Stok yönetimini geliştirmek için şunları öneriyorum:\n1. Düzenli sayım yapın\n2. Stok takip yazılımı kullanın\n3. Minimum-maksimum stok seviyeleri belirleyin"
            }
        }


class HealthResponse(BaseModel):
    """Health check response model"""
    
    status: str = Field(
        ...,
        description="Servis durumu",
        example="healthy"
    )
    version: str = Field(
        ...,
        description="API versiyonu",
        example="1.0.0"
    )
    ollama_status: str = Field(
        ...,
        description="Ollama model durumu",
        example="available"
    )


class MessageResponse(BaseModel):
    """Single message response"""
    id: int
    conversation_id: int
    message_type: str
    content: str
    sent_at: str
    is_read: bool
    
    class Config:
        from_attributes = True


class ConversationResponse(BaseModel):
    """Single conversation response"""
    id: int
    user_id: str
    session_id: str
    title: Optional[str] = None
    started_at: str
    ended_at: Optional[str] = None
    is_active: bool
    
    class Config:
        from_attributes = True


class ConversationListResponse(BaseModel):
    """List of conversations"""
    conversations: list[ConversationResponse]
    total: int


class MessageListResponse(BaseModel):
    """List of messages"""
    messages: list[MessageResponse]
    total: int


class CreateConversationRequest(BaseModel):
    """Request to create new conversation"""
    pass  # No fields needed, will auto-generate


class CreateConversationResponse(BaseModel):
    """Response for new conversation"""
    id: int
    session_id: str
    started_at: str


class StockAnalysisResponse(BaseModel):
    """Response model for stock analysis"""
    
    analysis: str = Field(
        ...,
        description="Detaylı stok ve satış analizi"
    )
    stock_count: int = Field(
        ...,
        description="Analiz edilen stok kalem sayısı"
    )
    sales_count: int = Field(
        ...,
        description="Analiz edilen satış kayıt sayısı"
    )
    
    class Config:
        json_schema_extra = {
            "example": {
                "analysis": "# STOK DURUMU ANALİZİ\n\n## Kritik Stok Uyarıları\n- Ürün X: 5 adet kaldı, acil sipariş gerekli...",
                "stock_count": 25,
                "sales_count": 150
            }
        }


class StockAnalysisHistoryItem(BaseModel):
    """Single item from stock analysis history"""
    id: int
    analysis_text: str
    stock_count: int
    sales_count: int
    total_stock_value: Optional[float] = None
    critical_items_count: int = 0
    low_stock_items: Optional[str] = None
    analysis_summary: Optional[str] = None
    created_at: str


class CVPoolUploadResponse(BaseModel):
    """Response after uploading a CV to the pool"""
    id: int
    full_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    experience_years: Optional[int] = None
    work_domain: Optional[str] = None
    education: Optional[str] = None
    skills: Optional[str] = None
    summary: Optional[str] = None
    cv_file_name: Optional[str] = None
    cv_url: Optional[str] = None
    created_at: Optional[str] = None


class CVPoolCandidateResponse(BaseModel):
    """A single candidate in the pool"""
    id: int
    full_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    experience_years: Optional[int] = None
    work_domain: Optional[str] = None
    education: Optional[str] = None
    skills: Optional[str] = None
    summary: Optional[str] = None
    cv_file_name: Optional[str] = None
    cv_url: Optional[str] = None
    created_at: Optional[str] = None


class CVPoolMatchRequest(BaseModel):
    """Request to match pool candidates against a job posting"""
    job_title: str = Field(..., description="İş ilanı başlığı", min_length=1)
    job_description: Optional[str] = Field(None, description="İş tanımı")
    job_requirements: Optional[str] = Field(None, description="Gereksinimler")
    limit: int = Field(10, description="Döndürülecek maksimum aday sayısı", ge=1, le=50)


class CVPoolMatchResult(BaseModel):
    """Single match result"""
    candidate_id: int
    full_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    experience_years: Optional[int] = None
    work_domain: Optional[str] = None
    education: Optional[str] = None
    skills: Optional[str] = None
    summary: Optional[str] = None
    cv_file_name: Optional[str] = None
    cv_url: Optional[str] = None
    match_score: int = Field(0, ge=0, le=100)
    match_reasoning: Optional[str] = None


class CVPoolMatchResponse(BaseModel):
    """Response for job-to-pool matching"""
    job_title: str
    total_candidates: int
    results: List[CVPoolMatchResult]


class CVAnalysisRequest(BaseModel):
    """Request model for CV analysis"""
    
    job_title: str = Field(
        ...,
        description="İş ilanı başlığı",
        example="Senior Backend Developer",
        min_length=1,
        max_length=500
    )
    job_description: Optional[str] = Field(
        None,
        description="İş ilanı açıklaması",
        example="Backend geliştirici pozisyonu için detaylı açıklama"
    )
    job_requirements: Optional[str] = Field(
        None,
        description="İş ilanı gereksinimleri",
        example="5 yıl deneyim, Java, Spring Boot"
    )
    company_name: Optional[str] = Field(
        None,
        description="Şirket adı",
        example="KobERP A.Ş."
    )
    cv_url: str = Field(
        ...,
        description="CV dosyasının presigned URL'i",
        example="https://storage.example.com/cv.pdf"
    )
    cv_file_name: Optional[str] = Field(
        None,
        description="CV dosya adı",
        example="john_doe_cv.pdf"
    )


class ReceiptAnalysisResponse(BaseModel):
    """Response model for receipt/expense analysis"""
    
    id: Optional[int] = Field(None, description="Analiz kayıt ID'si")
    tarih: Optional[str] = Field(None, description="Fiş tarihi (dd/mm/yyyy)", example="15/03/2026")
    tutar: Optional[float] = Field(None, description="Toplam tutar", example=125.50)
    kdv_orani: Optional[int] = Field(None, description="KDV oranı (%)", example=10)
    kdv_tutari: Optional[float] = Field(None, description="KDV tutarı", example=11.41)
    vergi_no: Optional[str] = Field(None, description="Satıcı vergi numarası", example="1234567890")
    satici_bilgisi: Optional[str] = Field(None, description="Satıcı/mağaza bilgisi", example="ABC Restoran, Kadıköy")
    fis_no: Optional[str] = Field(None, description="Fiş/fatura numarası", example="FIS-2026-001")
    kategori: Optional[str] = Field(None, description="Harcama kategorisi", example="YEMEK")
    muhasebe_kodu: Optional[str] = Field(None, description="Muhasebe hesap kodu", example="760")
    para_birimi: Optional[str] = Field(None, description="Para birimi", example="TL")
    confidence_score: Optional[int] = Field(None, description="AI güven puanı (0-100)", example=92)
    raw_response: Optional[str] = Field(None, description="Ham AI yanıtı")
    
    class Config:
        json_schema_extra = {
            "example": {
                "id": 1,
                "tarih": "15/03/2026",
                "tutar": 125.50,
                "kdv_orani": 10,
                "kdv_tutari": 11.41,
                "vergi_no": "1234567890",
                "satici_bilgisi": "ABC Restoran, Kadıköy",
                "fis_no": "FIS-2026-001",
                "kategori": "YEMEK",
                "muhasebe_kodu": "760",
                "para_birimi": "TL",
                "confidence_score": 92,
                "raw_response": "{...}"
            }
        }


class CVAnalysisResponse(BaseModel):
    """Response model for CV analysis"""
    
    analysis_id: int = Field(
        ...,
        description="Analiz kayıt ID'si"
    )
    analysis: str = Field(
        ...,
        description="Detaylı CV analizi ve değerlendirmesi"
    )
    compatibility_score: int = Field(
        ...,
        description="İş ilanına uyumluluk puanı (0-100 arası)",
        ge=0,
        le=100
    )
    strengths: Optional[str] = Field(
        None,
        description="Adayın güçlü yönleri"
    )
    weaknesses: Optional[str] = Field(
        None,
        description="Adayın zayıf yönleri veya eksiklikleri"
    )
    recommendations: Optional[str] = Field(
        None,
        description="Aday için öneriler"
    )
    matched_skills: Optional[str] = Field(
        None,
        description="Eşleşen yetenekler"
    )
    missing_skills: Optional[str] = Field(
        None,
        description="Eksik olan yetenekler"
    )
    
    class Config:
        json_schema_extra = {
            "example": {
                "analysis_id": 123,
                "analysis": "## CV DEĞERLENDİRMESİ\n\nAday, Senior Backend Developer pozisyonu için güçlü bir profil sunuyor...",
                "compatibility_score": 85,
                "strengths": "Python ve FastAPI konusunda deneyimli, microservices mimarisi bilgisi güçlü",
                "weaknesses": "Docker ve Kubernetes deneyimi sınırlı",
                "recommendations": "Container teknolojileri konusunda kendini geliştirmesi önerilir",
                "matched_skills": "Python, FastAPI, PostgreSQL, REST API",
                "missing_skills": "Docker, Kubernetes, AWS"
            }
        }

