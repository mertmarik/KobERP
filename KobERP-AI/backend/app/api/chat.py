from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Dict, List
from middleware.auth import verify_token
from services.gemini_service import gemini_service
from config import settings
from models.schemas import (
    ChatRequest, ChatResponse, ErrorResponse,
    ConversationListResponse, ConversationResponse,
    MessageListResponse, MessageResponse,
    CreateConversationRequest, CreateConversationResponse,
    CVAnalysisRequest, CVAnalysisResponse
)
from models.database import get_db, ChatbotConversation, ChatbotMessage, CVAnalysis
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
import logging
import uuid
from datetime import datetime

router = APIRouter()
logger = logging.getLogger(__name__)


@router.post(
    "/chat",
    response_model=ChatResponse,
    responses={
        401: {"model": ErrorResponse, "description": "Unauthorized"},
        500: {"model": ErrorResponse, "description": "Internal Server Error"}
    },
    summary="KobERP İşletme Asistanı ile Sohbet",
    description="""
    KOBİ'lere özel iş danışmanlığı chatbot endpoint'i.
    
    Bu endpoint işletme yönetimi, stok, finans, satış stratejileri gibi konularda
    KOBİ'lere yardımcı olan yapay zeka asistanıyla iletişim kurar.
    
    **Örnek Sorular:**
    - Stoğumu nasıl daha iyi yönetirim?
    - Nakit akışımı nasıl iyileştirebilirim?
    - Müşteri memnuniyetini artırmak için ne yapmalıyım?
    - Satışlarımı nasıl artırabilirim?
    - İşletmemin dijitalleşmesi için nereden başlamalıyım?
    """
)
async def chat_with_assistant(
    request: ChatRequest,
    token: Dict = Depends(verify_token),
    db: AsyncSession = Depends(get_db)
) -> ChatResponse:
    """
    KobERP Asistanı ile sohbet et
    
    Args:
        request: Kullanıcı sorusu ve opsiyonel session_id
        token: Auth0 JWT token (otomatik doğrulama)
        db: Database session
        
    Returns:
        ChatResponse: Asistanın yanıtı ve session_id
        
    Raises:
        HTTPException: Hata durumunda
    """
    
    try:
        user_id = token.get('sub')
        logger.info(f"Chat request received from user: {user_id}")
        logger.debug(f"Question: {request.question[:100]}...")  # Log first 100 chars
        
        # Get or create conversation
        conversation = None
        if request.session_id:
            # Try to find existing conversation
            result = await db.execute(
                select(ChatbotConversation).where(
                    ChatbotConversation.session_id == request.session_id,
                    ChatbotConversation.user_id == user_id,
                    ChatbotConversation.is_active == True
                )
            )
            conversation = result.scalar_one_or_none()
            logger.info(f"Found existing conversation: {conversation.id if conversation else 'None'}")
        
        # Create new conversation if not found
        if not conversation:
            session_id = str(uuid.uuid4())
            
            # Try to generate conversation title from the first question
            # This is done in background, don't block conversation creation
            conversation_title = None
            try:
                logger.info(f"Attempting to generate title for question: {request.question[:100]}...")
                conversation_title = gemini_service.generate_conversation_title(request.question)
                logger.info(f"Title generated successfully: {conversation_title}")
            except Exception as e:
                logger.warning(f"Failed to generate title: {str(e)}")
                conversation_title = None
            
            conversation = ChatbotConversation(
                user_id=user_id,
                session_id=session_id,
                title=conversation_title,
                is_active=True
            )
            db.add(conversation)
            await db.flush()  # Get conversation ID
            logger.info(f"✅ New conversation created with ID: {conversation.id}, session: {session_id}, title: {conversation_title or 'None'}")
        else:
            session_id = conversation.session_id
        
        # Save user message
        user_message = ChatbotMessage(
            conversation_id=conversation.id,
            message_type='user',
            content=request.question,
            is_read=True
        )
        db.add(user_message)
        
        # Get conversation history from database
        result = await db.execute(
            select(ChatbotMessage)
            .where(ChatbotMessage.conversation_id == conversation.id)
            .order_by(ChatbotMessage.sent_at)
            .limit(20)  # Last 20 messages
        )
        db_messages = result.scalars().all()
        
        # Build conversation history for Gemini (exclude the current question)
        conversation_history = []
        for msg in db_messages[:-1]:  # Exclude last message (current question)
            conversation_history.append({
                "role": msg.message_type,
                "content": msg.content
            })
        
        # Call Gemini service
        logger.info("Using Gemini for chat")
        answer = gemini_service.chat_with_assistant(
            question=request.question,
            conversation_history=conversation_history
        )
        
        # Save assistant message
        assistant_message = ChatbotMessage(
            conversation_id=conversation.id,
            message_type='assistant',
            content=answer,
            is_read=False
        )
        db.add(assistant_message)
        
        await db.commit()
        logger.info("✅ Chat response generated and saved successfully")
        
        return ChatResponse(session_id=session_id, answer=answer)
        
    except Exception as e:
        logger.error(f"Chat error: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Chat işlemi başarısız oldu: {str(e)}"
        )


@router.get(
    "/conversations",
    response_model=ConversationListResponse,
    summary="Kullanıcının tüm sohbetlerini getir",
    description="Kullanıcıya ait tüm chatbot conversation'larını listeler"
)
async def get_conversations(
    token: Dict = Depends(verify_token),
    db: AsyncSession = Depends(get_db),
    limit: int = Query(50, ge=1, le=100, description="Maksimum kayıt sayısı"),
    offset: int = Query(0, ge=0, description="Başlangıç indexi")
) -> ConversationListResponse:
    """
    Kullanıcının tüm sohbetlerini getir
    
    Args:
        token: Auth0 JWT token
        db: Database session
        limit: Maksimum sonuç sayısı
        offset: Sayfalama için offset
        
    Returns:
        ConversationListResponse: Sohbet listesi
    """
    try:
        user_id = token.get('sub')
        logger.info(f"Fetching conversations for user: {user_id}")
        
        # Get total count
        count_result = await db.execute(
            select(ChatbotConversation).where(
                ChatbotConversation.user_id == user_id
            )
        )
        total = len(count_result.scalars().all())
        
        # Get conversations with pagination
        result = await db.execute(
            select(ChatbotConversation)
            .where(ChatbotConversation.user_id == user_id)
            .order_by(desc(ChatbotConversation.started_at))
            .limit(limit)
            .offset(offset)
        )
        conversations = result.scalars().all()
        
        # Convert to response models
        conversation_list = [
            ConversationResponse(
                id=conv.id,
                user_id=conv.user_id,
                session_id=conv.session_id,
                title=conv.title,
                started_at=conv.started_at.isoformat(),
                ended_at=conv.ended_at.isoformat() if conv.ended_at else None,
                is_active=conv.is_active
            )
            for conv in conversations
        ]
        
        logger.info(f"✅ Found {total} conversations for user")
        return ConversationListResponse(conversations=conversation_list, total=total)
        
    except Exception as e:
        logger.error(f"Error fetching conversations: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Sohbetler getirilemedi: {str(e)}"
        )


@router.get(
    "/conversations/{session_id}/messages",
    response_model=MessageListResponse,
    summary="Bir sohbetin mesajlarını getir",
    description="Belirli bir conversation'a ait tüm mesajları getirir"
)
async def get_conversation_messages(
    session_id: str,
    token: Dict = Depends(verify_token),
    db: AsyncSession = Depends(get_db),
    limit: int = Query(100, ge=1, le=500, description="Maksimum mesaj sayısı"),
    offset: int = Query(0, ge=0, description="Başlangıç indexi")
) -> MessageListResponse:
    """
    Bir sohbetin mesajlarını getir
    
    Args:
        session_id: Sohbet oturumu ID'si
        token: Auth0 JWT token
        db: Database session
        limit: Maksimum mesaj sayısı
        offset: Sayfalama için offset
        
    Returns:
        MessageListResponse: Mesaj listesi
    """
    try:
        user_id = token.get('sub')
        logger.info(f"Fetching messages for session: {session_id}, user: {user_id}")
        
        # Verify conversation belongs to user
        conv_result = await db.execute(
            select(ChatbotConversation).where(
                ChatbotConversation.session_id == session_id,
                ChatbotConversation.user_id == user_id
            )
        )
        conversation = conv_result.scalar_one_or_none()
        
        if not conversation:
            raise HTTPException(
                status_code=404,
                detail="Sohbet bulunamadı veya size ait değil"
            )
        
        # Get total count
        count_result = await db.execute(
            select(ChatbotMessage).where(
                ChatbotMessage.conversation_id == conversation.id
            )
        )
        total = len(count_result.scalars().all())
        
        # Get messages with pagination
        result = await db.execute(
            select(ChatbotMessage)
            .where(ChatbotMessage.conversation_id == conversation.id)
            .order_by(ChatbotMessage.sent_at)
            .limit(limit)
            .offset(offset)
        )
        messages = result.scalars().all()
        
        # Convert to response models
        message_list = [
            MessageResponse(
                id=msg.id,
                conversation_id=msg.conversation_id,
                message_type=msg.message_type,
                content=msg.content,
                sent_at=msg.sent_at.isoformat(),
                is_read=msg.is_read
            )
            for msg in messages
        ]
        
        logger.info(f"✅ Found {total} messages for conversation")
        return MessageListResponse(messages=message_list, total=total)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching messages: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Mesajlar getirilemedi: {str(e)}"
        )


@router.post(
    "/conversations",
    response_model=CreateConversationResponse,
    summary="Yeni sohbet oluştur",
    description="Kullanıcı için yeni boş bir chatbot conversation oluşturur"
)
async def create_conversation(
    token: Dict = Depends(verify_token),
    db: AsyncSession = Depends(get_db)
) -> CreateConversationResponse:
    """
    Yeni sohbet oluştur
    
    Args:
        token: Auth0 JWT token
        db: Database session
        
    Returns:
        CreateConversationResponse: Yeni sohbet bilgisi
    """
    try:
        user_id = token.get('sub')
        logger.info(f"Creating new conversation for user: {user_id}")
        
        session_id = str(uuid.uuid4())
        conversation = ChatbotConversation(
            user_id=user_id,
            session_id=session_id,
            is_active=True
        )
        db.add(conversation)
        await db.commit()
        await db.refresh(conversation)
        
        logger.info(f"✅ New conversation created with ID: {conversation.id}")
        
        return CreateConversationResponse(
            id=conversation.id,
            session_id=conversation.session_id,
            started_at=conversation.started_at.isoformat()
        )
        
    except Exception as e:
        logger.error(f"Error creating conversation: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Sohbet oluşturulamadı: {str(e)}"
        )


@router.delete(
    "/conversations/{session_id}",
    summary="Sohbet sil",
    description="Belirtilen sohbeti ve tüm mesajlarını siler"
)
async def delete_conversation(
    session_id: str,
    token: Dict = Depends(verify_token),
    db: AsyncSession = Depends(get_db)
):
    """
    Sohbet sil
    
    Args:
        session_id: Silinecek sohbetin session ID'si
        token: Auth0 JWT token
        db: Database session
        
    Returns:
        dict: Başarı mesajı
    """
    try:
        user_id = token.get('sub')
        logger.info(f"Deleting conversation {session_id} for user: {user_id}")
        
        # Find conversation
        result = await db.execute(
            select(ChatbotConversation)
            .where(ChatbotConversation.session_id == session_id)
            .where(ChatbotConversation.user_id == user_id)
        )
        conversation = result.scalar_one_or_none()
        
        if not conversation:
            raise HTTPException(
                status_code=404,
                detail="Sohbet bulunamadı veya bu sohbete erişim yetkiniz yok"
            )
        
        # Delete all messages first (if cascade is not set)
        await db.execute(
            select(ChatbotMessage)
            .where(ChatbotMessage.conversation_id == conversation.id)
        )
        messages_result = await db.execute(
            select(ChatbotMessage)
            .where(ChatbotMessage.conversation_id == conversation.id)
        )
        messages = messages_result.scalars().all()
        
        for message in messages:
            await db.delete(message)
        
        # Delete conversation
        await db.delete(conversation)
        await db.commit()
        
        logger.info(f"✅ Conversation {session_id} and {len(messages)} messages deleted")
        
        return {
            "success": True,
            "message": "Sohbet başarıyla silindi",
            "deleted_messages": len(messages)
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting conversation: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Sohbet silinemedi: {str(e)}"
        )


@router.post(
    "/analyze-cv",
    response_model=CVAnalysisResponse,
    responses={
        401: {"model": ErrorResponse, "description": "Unauthorized"},
        500: {"model": ErrorResponse, "description": "Internal Server Error"}
    },
    summary="CV'yi İş İlanına Göre Analiz Et",
    description="""
    CV dosyasını verilen iş ilanına göre analiz eder ve uyumluluk puanı verir.
    
    Bu endpoint:
    - CV'yi presigned URL'den indirir
    - İş ilanı gereksinimleriyle karşılaştırır
    - Adayın güçlü ve zayıf yönlerini belirler
    - 0-100 arası uyumluluk puanı hesaplar
    - Eşleşen ve eksik yetenekleri listeler
    - Aday için öneriler sunar
    - Tüm analizi database'e kaydeder
    
    **Kullanım Alanları:**
    - İş başvurularını otomatik değerlendirme
    - Aday eleme sürecini hızlandırma
    - Objektif değerlendirme kriterleri oluşturma
    - CV ve iş ilanı eşleşme analizi
    """
)
async def analyze_cv(
    request: CVAnalysisRequest,
    token: Dict = Depends(verify_token),
    db: AsyncSession = Depends(get_db)
) -> CVAnalysisResponse:
    """
    CV'yi iş ilanına göre analiz et ve uyumluluk puanı ver
    
    Args:
        request: İş ilanı bilgileri ve CV URL'i
        token: Auth0 JWT token (otomatik doğrulama)
        db: Database session
        
    Returns:
        CVAnalysisResponse: Detaylı analiz ve uyumluluk puanı
        
    Raises:
        HTTPException: Hata durumunda
    """
    
    try:
        user_id = token.get('sub')
        user_email = token.get('email')
        logger.info(f"CV analysis request received from user: {user_id}")
        logger.info(f"Job: {request.job_title}, CV URL: {request.cv_url[:50]}...")
        
        # Track processing time
        import time
        start_time = time.time()
        
        # Analyze CV using Gemini
        logger.info("Starting CV analysis with Gemini")
        analysis_result = await gemini_service.analyze_cv_for_job(
            cv_url=request.cv_url,
            job_title=request.job_title,
            job_description=request.job_description,
            job_requirements=request.job_requirements
        )
        
        processing_time_ms = int((time.time() - start_time) * 1000)
        logger.info(f"CV analysis completed in {processing_time_ms}ms")
        
        # Save analysis to database
        cv_analysis = CVAnalysis(
            user_id=user_id,
            user_email=user_email,
            job_title=request.job_title,
            job_description=request.job_description,
            job_requirements=request.job_requirements,
            company_name=request.company_name,
            cv_url=request.cv_url,
            cv_file_name=request.cv_file_name,
            analysis_text=analysis_result['analysis'],
            compatibility_score=analysis_result['compatibility_score'],
            strengths=analysis_result.get('strengths'),
            weaknesses=analysis_result.get('weaknesses'),
            recommendations=analysis_result.get('recommendations'),
            matched_skills=analysis_result.get('matched_skills'),
            missing_skills=analysis_result.get('missing_skills'),
            status='success',
            model_used=settings.gemini_model,
            processing_time_ms=processing_time_ms
        )
        
        db.add(cv_analysis)
        await db.commit()
        await db.refresh(cv_analysis)
        
        logger.info(f"✅ CV analysis saved to database with ID: {cv_analysis.id}")
        
        return CVAnalysisResponse(
            analysis_id=cv_analysis.id,
            analysis=cv_analysis.analysis_text,
            compatibility_score=cv_analysis.compatibility_score,
            strengths=cv_analysis.strengths,
            weaknesses=cv_analysis.weaknesses,
            recommendations=cv_analysis.recommendations,
            matched_skills=cv_analysis.matched_skills,
            missing_skills=cv_analysis.missing_skills
        )
        
    except Exception as e:
        logger.error(f"CV analysis error: {str(e)}", exc_info=True)
        
        # Try to save error to database
        try:
            error_analysis = CVAnalysis(
                user_id=user_id,
                user_email=user_email,
                job_title=request.job_title,
                job_description=request.job_description,
                job_requirements=request.job_requirements,
                company_name=request.company_name,
                cv_url=request.cv_url,
                cv_file_name=request.cv_file_name,
                analysis_text="",
                compatibility_score=0,
                status='error',
                error_message=str(e),
                model_used=settings.gemini_model
            )
            db.add(error_analysis)
            await db.commit()
        except:
            pass  # If we can't save error, just continue
        
        raise HTTPException(
            status_code=500,
            detail=f"CV analizi başarısız oldu: {str(e)}"
        )

