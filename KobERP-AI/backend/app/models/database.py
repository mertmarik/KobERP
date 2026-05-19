from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import declarative_base, relationship
from sqlalchemy import Column, BigInteger, String, DECIMAL, Integer, Text, TIMESTAMP, Date, Boolean, ForeignKey
from datetime import datetime
from config import settings
import logging
import re

logger = logging.getLogger(__name__)

# Construct database URL from components
def get_database_url() -> str:
    """Build PostgreSQL async URL from settings"""
    # Extract host, port, and database name from DATABASE_URL
    # Format: jdbc:postgresql://localhost:5432/koberpDB or postgresql://localhost:5432/koberpDB
    url = settings.database_url
    
    logger.info(f"Building database URL from: {url}")
    
    # Remove jdbc: prefix if present
    url = url.replace('jdbc:', '')
    
    # Extract components
    match = re.match(r'postgresql://([^:]+):(\d+)/(.+)', url)
    if match:
        host = match.group(1)
        port = match.group(2)
        database = match.group(3)
        
        # Build async URL with credentials (mask password in log)
        db_url = f"postgresql+asyncpg://{settings.database_username}:{settings.database_password}@{host}:{port}/{database}"
        logger.info(f"Database connection: postgresql+asyncpg://{settings.database_username}:***@{host}:{port}/{database}")
        return db_url
    else:
        raise ValueError(f"Invalid DATABASE_URL format: {url}")

# Create async engine
logger.info("Creating database engine...")
engine = create_async_engine(
    get_database_url(),
    pool_size=settings.database_pool_size,
    max_overflow=settings.database_max_overflow,
    echo=settings.debug
)
logger.info("Database engine created successfully")

# Create session factory
AsyncSessionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False
)

# Base class for models
Base = declarative_base()


class DocumentAnalysis(Base):
    """Document analysis model"""
    __tablename__ = 'document_analyses'
    __table_args__ = {'schema': 'erp'}
    
    id = Column(BigInteger, primary_key=True, autoincrement=True)
    user_id = Column(String(255), nullable=False, index=True)
    user_email = Column(String(255))
    
    # Analysis results
    tarih = Column(Date)
    firma = Column(String(255), index=True)
    ucret = Column(DECIMAL(10, 2))
    para_birimi = Column(String(10))
    vergi_miktari = Column(DECIMAL(10, 2))
    raw_response = Column(Text)
    
    # File information
    file_name = Column(String(255))
    file_url = Column(String(500))
    
    # Processing information
    status = Column(String(50), default='success')
    error_message = Column(Text)
    model_used = Column(String(50))
    processing_time_ms = Column(Integer)
    
    # Timestamps
    created_at = Column(TIMESTAMP, default=datetime.utcnow)
    updated_at = Column(TIMESTAMP, default=datetime.utcnow, onupdate=datetime.utcnow)


class ChatbotConversation(Base):
    """Chatbot conversation model"""
    __tablename__ = 'chatbot_conversations'
    __table_args__ = {'schema': 'erp'}
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(String(255), nullable=False, index=True)
    session_id = Column(String(100), unique=True, index=True)
    title = Column(String(255), nullable=True)
    started_at = Column(TIMESTAMP, default=datetime.utcnow)
    ended_at = Column(TIMESTAMP, nullable=True)
    is_active = Column(Boolean, default=True)
    
    # Relationship to messages
    messages = relationship("ChatbotMessage", back_populates="conversation", cascade="all, delete-orphan")


class ChatbotMessage(Base):
    """Chatbot message model"""
    __tablename__ = 'chatbot_messages'
    __table_args__ = {'schema': 'erp'}
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    conversation_id = Column(Integer, ForeignKey('erp.chatbot_conversations.id'), nullable=False, index=True)
    message_type = Column(String(50), nullable=False)  # 'user' or 'assistant'
    content = Column(Text, nullable=False)
    sent_at = Column(TIMESTAMP, default=datetime.utcnow)
    is_read = Column(Boolean, default=False)
    
    # Relationship to conversation
    conversation = relationship("ChatbotConversation", back_populates="messages")


class StockItem(Base):
    """Stock items model"""
    __tablename__ = 'stock_items'
    __table_args__ = {'schema': 'stock'}
    
    id = Column(BigInteger, primary_key=True, autoincrement=True)
    stock_code = Column(String(20))
    name = Column(String(200))
    quantity = Column(DECIMAL(10, 2))
    unit = Column(String(50))
    unit_price = Column(DECIMAL(12, 2))
    total_value = Column(DECIMAL(15, 2))
    type = Column(String(100))
    product_type = Column(String(20))  # HAMMADDE, YARI_MAMUL, MAMUL, DIGER
    supplier = Column(String(200))
    min_stock_level = Column(Integer)
    max_stock_level = Column(Integer)
    barcode = Column(String(100))
    description = Column(Text)
    location = Column(String(100))
    is_active = Column(Boolean, default=True)
    company_id = Column(String(100), default='default')
    created_at = Column(TIMESTAMP, default=datetime.utcnow)
    updated_at = Column(TIMESTAMP, default=datetime.utcnow, onupdate=datetime.utcnow)


class StockMovement(Base):
    """Stock movements model"""
    __tablename__ = 'stock_movements'
    __table_args__ = {'schema': 'stock'}

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    stock_item_id = Column(BigInteger, ForeignKey('stock.stock_items.id'))
    movement_type = Column(String(20))  # GIRIS, CIKIS, SAYIM_DUZELTME
    quantity = Column(DECIMAL(12, 2))
    unit = Column(String(50))
    operator = Column(String(255))
    document_no = Column(String(100))
    description = Column(Text)
    movement_date = Column(TIMESTAMP)
    company_id = Column(String(100), default='default')


class Sale(Base):
    """Sales model"""
    __tablename__ = 'sales'
    __table_args__ = {'schema': 'sales'}
    
    id = Column(BigInteger, primary_key=True, autoincrement=True)
    stock_id = Column(BigInteger, ForeignKey('stock.stock_items.id'))
    sale_price = Column(Integer)
    profit = Column(Integer)
    last_sale_date = Column(Date)
    sale_quantity = Column(String(255))
    document_uploaded = Column(Boolean, default=False)
    customer_name = Column(String(255))
    customer_phone = Column(String(255))


class StockAnalysisHistory(Base):
    """Stock analysis history model"""
    __tablename__ = 'stock_analysis_history'
    __table_args__ = {'schema': 'erp'}
    
    id = Column(BigInteger, primary_key=True, autoincrement=True)
    user_id = Column(String(255), nullable=False, index=True)
    analysis_text = Column(Text, nullable=False)
    stock_count = Column(Integer, nullable=False, default=0)
    sales_count = Column(Integer, nullable=False, default=0)
    total_stock_value = Column(DECIMAL(15, 2))
    total_profit = Column(DECIMAL(15, 2))
    critical_items_count = Column(Integer, default=0)
    low_stock_items = Column(Text)
    analysis_summary = Column(Text)
    created_at = Column(TIMESTAMP, default=datetime.utcnow)
    updated_at = Column(TIMESTAMP, default=datetime.utcnow, onupdate=datetime.utcnow)


class CVAnalysis(Base):
    """CV analysis model"""
    __tablename__ = 'cv_analyses'
    __table_args__ = {'schema': 'erp'}
    
    id = Column(BigInteger, primary_key=True, autoincrement=True)
    
    # User information
    user_id = Column(String(255), nullable=False, index=True)
    user_email = Column(String(255))
    
    # Job posting information
    job_title = Column(String(500), nullable=False)
    job_description = Column(Text, nullable=False)
    job_requirements = Column(Text)
    company_name = Column(String(255), index=True)
    
    # CV information
    cv_url = Column(String(1000), nullable=False)
    cv_file_name = Column(String(255))
    
    # Analysis results
    analysis_text = Column(Text)
    compatibility_score = Column(Integer)
    strengths = Column(Text)
    weaknesses = Column(Text)
    recommendations = Column(Text)
    matched_skills = Column(Text)
    missing_skills = Column(Text)
    
    # Processing information
    status = Column(String(50), default='success')
    error_message = Column(Text)
    model_used = Column(String(100))
    processing_time_ms = Column(Integer)
    
    # Timestamps
    created_at = Column(TIMESTAMP, default=datetime.utcnow)
    updated_at = Column(TIMESTAMP, default=datetime.utcnow, onupdate=datetime.utcnow)


class CVPool(Base):
    """CV pool model — stores parsed candidate profiles for the candidate pool"""
    __tablename__ = 'cv_pool'
    __table_args__ = {'schema': 'erp'}

    id = Column(BigInteger, primary_key=True, autoincrement=True)

    # Uploader info
    user_id = Column(String(255), nullable=False, index=True)
    user_email = Column(String(255))
    company_id = Column(String(100), nullable=False, default='default', index=True)

    # Extracted candidate profile (filled by AI on upload)
    full_name = Column(String(255))
    email = Column(String(255))
    phone = Column(String(100))
    experience_years = Column(Integer)
    work_domain = Column(String(500))
    education = Column(Text)
    skills = Column(Text)
    summary = Column(Text)

    # File storage
    cv_file_name = Column(String(255))
    minio_object_name = Column(String(500))
    cv_url = Column(String(1000))

    # Meta
    status = Column(String(50), default='active')
    created_at = Column(TIMESTAMP, default=datetime.utcnow)
    updated_at = Column(TIMESTAMP, default=datetime.utcnow, onupdate=datetime.utcnow)


class ReceiptAnalysis(Base):
    """Receipt/expense analysis model for AI-driven expense management"""
    __tablename__ = 'receipt_analyses'
    __table_args__ = {'schema': 'erp'}
    
    id = Column(BigInteger, primary_key=True, autoincrement=True)
    
    # User information
    user_id = Column(String(255), nullable=False, index=True)
    user_email = Column(String(255))
    
    # Extracted receipt data
    tarih = Column(Date)
    tutar = Column(DECIMAL(12, 2))
    kdv_orani = Column(Integer)
    kdv_tutari = Column(DECIMAL(12, 2))
    vergi_no = Column(String(20))
    satici_bilgisi = Column(String(500))
    fis_no = Column(String(100))
    kategori = Column(String(50), index=True)
    muhasebe_kodu = Column(String(10))
    para_birimi = Column(String(10), default='TL')
    confidence_score = Column(Integer)
    
    # File information
    file_name = Column(String(255))
    file_url = Column(String(500))
    
    # Processing information
    raw_response = Column(Text)
    status = Column(String(50), default='success')
    error_message = Column(Text)
    model_used = Column(String(50))
    processing_time_ms = Column(Integer)
    
    # Timestamps
    created_at = Column(TIMESTAMP, default=datetime.utcnow)
    updated_at = Column(TIMESTAMP, default=datetime.utcnow, onupdate=datetime.utcnow)


# Dependency for getting DB session
async def get_db():
    """Get database session"""
    logger.debug("Creating new database session")
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
            logger.debug("Database session committed successfully")
        except Exception as e:
            await session.rollback()
            logger.error(f"Database session error, rolling back: {str(e)}")
            raise
        finally:
            await session.close()
            logger.debug("Database session closed")
