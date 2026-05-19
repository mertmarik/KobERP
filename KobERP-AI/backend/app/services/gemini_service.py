import google.generativeai as genai
from typing import Dict, Optional
from config import settings
import base64
import logging
import httpx
import io
import asyncio
import re as _re_module
from PyPDF2 import PdfReader

logger = logging.getLogger(__name__)


class GeminiService:
    """Service for analyzing documents and chatting using Google Gemini"""
    
    def __init__(self):
        self.model_name = settings.gemini_model
        genai.configure(api_key=settings.gemini_api_key)
        
        # Use the correct model name format
        if 'models/' not in self.model_name:
            model_path = f'models/{self.model_name}'
        else:
            model_path = self.model_name
            
        self.model = genai.GenerativeModel(model_path)
        logger.info(f"Gemini service initialized with model: {model_path}")

    async def _generate_with_retry(self, *args, max_retries: int = 3, **kwargs):
        """Call model.generate_content with automatic retry on 429 rate-limit errors."""
        last_exc = None
        for attempt in range(max_retries):
            try:
                return self.model.generate_content(*args, **kwargs)
            except Exception as e:
                err_str = str(e)
                if "429" in err_str or "quota" in err_str.lower() or "rate" in err_str.lower():
                    # Try to parse the suggested retry delay from the error message
                    delay_match = _re_module.search(r'retry[_\s]delay\s*\{?\s*seconds:\s*(\d+)', err_str, _re_module.IGNORECASE)
                    wait = int(delay_match.group(1)) + 2 if delay_match else (15 * (attempt + 1))
                    wait = min(wait, 65)  # cap at 65s
                    logger.warning(f"Gemini 429 rate limit (attempt {attempt+1}/{max_retries}), waiting {wait}s...")
                    await asyncio.sleep(wait)
                    last_exc = e
                else:
                    raise e
        raise last_exc
    
    def analyze_document_with_vision(self, image_bytes: bytes) -> Dict[str, Optional[str]]:
        """
        Analyze document image using Gemini vision
        
        Args:
            image_bytes: Image file content as bytes
            
        Returns:
            Dict containing extracted information
        """
        
        prompt = """Sen bir muhasebe belgesi analiz asistanısın. Sana verilen görsel bir fatura, fiş veya muhasebe belgesidir.

Görseli analiz et ve şu formatta yanıt ver:

Tarih: [dd/mm/yyyy formatında tarih veya "bulunamadı"]
Firma: [firma/mağaza adı veya "bulunamadı"]
Ücret: [toplam tutar ve para birimi veya "bulunamadı"]
Vergi Miktarı: [KDV/vergi tutarı ve para birimi veya "bulunamadı"]

Sadece bu 4 satırı yaz, başka açıklama ekleme."""

        try:
            logger.info("Sending image to Gemini for analysis")
            
            # Prepare image part
            image_part = {
                "mime_type": "image/jpeg",
                "data": image_bytes
            }
            
            # Generate content
            response = self.model.generate_content([prompt, image_part])
            content = response.text.strip()
            
            logger.info("Gemini analysis completed successfully")
            
            # Parse the response
            result = {
                'tarih': None,
                'firma': None,
                'ucret': None,
                'vergi_miktari': None,
                'raw_response': content
            }
            
            lines = content.split('\n')
            for line in lines:
                line = line.strip()
                if line.startswith('Tarih:'):
                    value = line.replace('Tarih:', '').strip()
                    if value and value.lower() != 'bulunamadı':
                        result['tarih'] = value
                elif line.startswith('Firma:'):
                    value = line.replace('Firma:', '').strip()
                    if value and value.lower() != 'bulunamadı':
                        result['firma'] = value
                elif line.startswith('Ücret:') or line.startswith('Ucret:'):
                    value = line.replace('Ücret:', '').replace('Ucret:', '').strip()
                    if value and value.lower() != 'bulunamadı':
                        result['ucret'] = value
                elif line.startswith('Vergi Miktarı:') or line.startswith('Vergi Miktari:'):
                    value = line.replace('Vergi Miktarı:', '').replace('Vergi Miktari:', '').strip()
                    if value and value.lower() != 'bulunamadı':
                        result['vergi_miktari'] = value
            
            return result
            
        except Exception as e:
            logger.error(f"Gemini analysis failed: {str(e)}")
            raise Exception(f"Gemini analysis failed: {str(e)}")
    
    def chat_with_assistant(self, question: str, conversation_history: list = None) -> str:
        """
        Chat with KobERP business assistant using Gemini
        
        Args:
            question: User's question
            conversation_history: Optional previous messages
            
        Returns:
            str: Assistant's response
        """
        
        system_prompt = """Sen KobERP Asistanı'sın, küçük ve orta ölçekli işletmelere (KOBİ) yardımcı olan uzman bir iş danışmanısın.

Görevin:
- İşletme yönetimi, finans, muhasebe, stok yönetimi, satış stratejileri hakkında pratik öneriler sunmak
- Türkiye'deki KOBİ'lere özel tavsiyelerde bulunmak
- Net, anlaşılır ve uygulanabilir çözümler önermek
- İşletme sahiplerinin günlük sorunlarına hızlı yanıtlar vermek

Uzmanlık alanların:
- Stok yönetimi ve envanter optimizasyonu
- Nakit akışı ve finansal planlama
- Satış ve pazarlama stratejileri
- Müşteri ilişkileri yönetimi (CRM)
- Operasyonel verimlilik
- Dijital dönüşüm ve teknoloji kullanımı
- Vergi ve muhasebe konularında temel bilgiler
- İş geliştirme ve büyüme stratejileri

Önemli kurallar:
- Sadece KOBİ'lerle ve işletme yönetimiyle ilgili sorulara yanıt ver
- Eğer soru işletme yönetimiyle alakalı değilse, kibarca konuyla ilgili sorular sormasını iste
- Türkçe ve samimi bir dil kullan
- Kısa ve öz yanıtlar ver, gerekirse madde madde açıkla
- Gereksiz teknik jargon kullanma, anlaşılır ol"""

        try:
            logger.info("Sending chat request to Gemini")
            
            # Build full prompt with history
            full_prompt = system_prompt + "\n\n"
            
            if conversation_history:
                for msg in conversation_history:
                    role = msg.get('role', 'user')
                    content = msg.get('content', '')
                    full_prompt += f"{role.upper()}: {content}\n\n"
            
            full_prompt += f"USER: {question}\n\nASSISTANT:"
            
            # Generate response
            response = self.model.generate_content(full_prompt)
            answer = response.text.strip()
            
            logger.info("Gemini chat completed successfully")
            return answer
            
        except Exception as e:
            logger.error(f"Gemini chat failed: {str(e)}")
            raise Exception(f"Chat failed: {str(e)}")
    
    def analyze_stock_with_movements(self, formatted_data: str) -> str:
        """
        Analyze stock items and movements (GIRIS/CIKIS/SAYIM_DUZELTME) by product type
        (HAMMADDE / YARI_MAMUL / MAMUL / DIGER) to provide actionable business insights.
        """
        try:
            logger.info("Starting stock movement analysis with Gemini")

            prompt = f"""Sen bir üretim ve stok yönetimi uzmanısın. Aşağıdaki stok verileri YALNIZCA bu şirkete ait olup stok hareketlerine (giriş/çıkış/düzeltme) dayanmaktadır.

{formatted_data}

Verileri analiz et. Analizini aşağıdaki başlıklara göre yap ve her başlıkta YALNIZCA verilen verilere dayandır, tahmin veya varsayım ekleme.

---

## 1. HAMMADDE ANALİZİ
- Kritik seviyeye düşmüş veya yaklaşmış hammaddeler hangileri?
- Hammadde giriş/çıkış dengesi nasıl? Hangi hammadde en çok tüketiliyor?
- Tedarik sürekliliği için dikkat edilmesi gereken kalemler neler?
- Sayım düzeltmesi yapılan hammadde var mı? Nedeni ne olabilir?

## 2. YARI MAMUL ANALİZİ
- Yarı mamul stok seviyeleri üretim akışını destekliyor mu?
- Hangi yarı mamullerde stok birikmesi (aşırı stok) var?
- Hangi yarı mamuller kritik seviyede ya da hiç hareket görmüyor?
- Giriş-çıkış dengesi üretim verimliliği hakkında ne söylüyor?

## 3. MAMUL ANALİZİ
- Mamul stok seviyeleri talep ile uyumlu mu?
- En fazla çıkış yapılan (hızlı hareket eden) mamuller hangileri?
- Stokta bekleyen, uzun süredir çıkış olmayan mamul var mı?
- Mamul stok değeri açısından en kritik kalemler hangileri?

## 4. STOK HAREKETİ DEĞERLENDİRMESİ
- Hangi ürünlerde net negatif hareket var (çıkış girişi geçiyor)?
- Hangi ürünlerde net pozitif hareket var (giriş birikmesi)?
- Sayım düzeltmeleri hangi kalemlerde yapılmış, bu ne anlama geliyor?
- Hareketsiz (işlem görmeyen) stok var mı?

## 5. KRİTİK STOK UYARILARI
- Min stok seviyesinin altına düşmüş veya %20'si içinde olan tüm kalemleri listele
- Max stok seviyesini aşmış kalemler var mı?
- Acil sipariş/tedarik gerektirecek kalemler neler?

## 6. AKSİYON PLANI
**Bu Hafta (Acil):**
- Hangi hammadde/yarı mamul/mamul için acil tedarik/üretim kararı verilmeli?

**Bu Ay:**
- Hangi kalemlerin stok parametreleri (min/max) güncellenmeli?
- Hangi tedarikçilerle iletişime geçilmeli?

**Orta Vade (3 Ay):**
- Stok yapısında hangi iyileştirmeler yapılmalı?
- Üretim-stok dengesini optimize etmek için ne yapılmalı?

---

KURALLAR:
- Yalnızca verilen verilerdeki ürün isimlerini, sayıları ve tipleri kullan
- Her bulguyu veriden gelen bir sayıyla destekle
- Türkçe, sade ve anlaşılır bir dil kullan
- Üretim işletmesi perspektifinden bak (hammadde → yarı mamul → mamul zinciri)
- Eğer bir kategoride veri yoksa "Bu kategoride veri bulunmuyor" yaz"""

            response = self.model.generate_content(prompt)
            analysis = response.text.strip()

            logger.info("Stock movement analysis completed successfully")
            return analysis

        except Exception as e:
            logger.error(f"Stock movement analysis failed: {str(e)}")
            raise Exception(f"Stock movement analysis failed: {str(e)}")

    # Keep old method as alias for backward compatibility
    def analyze_stock_and_sales(self, formatted_data: str) -> str:
        return self.analyze_stock_with_movements(formatted_data)
    
    def generate_conversation_title(self, question: str) -> str:
        """
        Generate a short, descriptive title for a conversation based on the first question
        
        Args:
            question: User's first question
            
        Returns:
            str: A short title (max 50 characters), or None if generation fails
        """
        try:
            # Input validation
            if not question or not question.strip():
                return None
            
            # Truncate very long questions for title generation
            truncated_question = question[:200] if len(question) > 200 else question
            
            prompt = f"""Aşağıdaki sorudan kısa bir başlık oluştur. Başlık maksimum 50 karakter olmalı, öz ve anlamlı olmalı.

Soru: {truncated_question}

Sadece başlığı yaz, başka açıklama ekleme. Örnek: "Stok Yönetimi Önerileri" veya "Nakit Akışı İyileştirme"""
            
            response = self.model.generate_content(prompt)
            
            if not response or not response.text:
                logger.warning("Gemini returned empty response for title generation")
                return None
            
            title = response.text.strip()
            
            if not title:
                logger.warning("Gemini returned empty title")
                return None
            
            # Ensure title is not too long
            if len(title) > 50:
                title = title[:47] + "..."
            
            logger.info(f"Generated conversation title: {title}")
            return title
            
        except Exception as e:
            logger.error(f"Failed to generate conversation title: {str(e)}", exc_info=True)
            return None
    
    def analyze_receipt(self, image_bytes: bytes) -> Dict:
        """
        Analyze receipt/invoice image using Gemini vision for expense management.
        Extracts structured financial data including VAT, vendor info, and auto-categorizes.
        
        Args:
            image_bytes: Receipt/invoice image as bytes
            
        Returns:
            Dict with extracted receipt fields
        """
        prompt = """Sen bir masraf yönetimi fiş/fatura analiz uzmanısın. Sana verilen görsel bir restoran fişi, taksi faturası, otel faturası, yakıt fişi veya benzeri bir harcama belgesidir.

Görseli dikkatli analiz et ve aşağıdaki JSON formatında yanıt ver. SADECE JSON döndür, başka açıklama ekleme:

{
  "tarih": "dd/mm/yyyy formatında tarih veya null",
  "tutar": 0.00,
  "kdv_orani": 0,
  "kdv_tutari": 0.00,
  "vergi_no": "satıcının vergi numarası veya null",
  "satici_bilgisi": "satıcı/mağaza/restoran adı ve adresi veya null",
  "fis_no": "fiş veya fatura numarası veya null",
  "kategori": "YEMEK veya ULASIM veya KONAKLAMA veya YAKIT veya OFIS_MALZEMESI veya DIGER",
  "muhasebe_kodu": "760 veya 770 veya uygun muhasebe kodu",
  "para_birimi": "TL veya USD veya EUR",
  "confidence_score": 0
}

Kurallar:
- tutar: Toplam tutarı sayısal olarak yaz (örn: 125.50). Para birimi sembolü ekleme.
- kdv_orani: KDV oranını yüzde olarak yaz (örn: 10, 20). Fişte yoksa hesaplama yap.
- kdv_tutari: KDV tutarını sayısal olarak yaz.
- kategori: Şu kategorilerden birini seç:
  * YEMEK: Restoran, kafe, yemek siparişi
  * ULASIM: Taksi, otobüs, uçak bileti, metro
  * KONAKLAMA: Otel, pansiyon, apart
  * YAKIT: Benzin, motorin, LPG, şarj
  * OFIS_MALZEMESI: Kırtasiye, bilgisayar ekipmanı
  * DIGER: Yukarıdakilere uymayan
- muhasebe_kodu: Kategoriye göre ata:
  * YEMEK → "760" (Pazarlama Satış Giderleri)
  * ULASIM → "770" (Genel Yönetim Giderleri)
  * KONAKLAMA → "770" (Genel Yönetim Giderleri)
  * YAKIT → "770" (Genel Yönetim Giderleri)
  * OFIS_MALZEMESI → "770" (Genel Yönetim Giderleri)
  * DIGER → "770" (Genel Yönetim Giderleri)
- confidence_score: 0-100 arası güven puanı. Ne kadar net okuyabildiğine göre belirle.

SADECE geçerli JSON döndür."""

        try:
            logger.info("Sending receipt image to Gemini for expense analysis")
            
            image_part = {
                "mime_type": "image/jpeg",
                "data": image_bytes
            }
            
            response = self.model.generate_content([prompt, image_part])
            content = response.text.strip()
            
            logger.info("Gemini receipt analysis completed successfully")
            
            # Parse JSON response
            import json
            # Clean markdown code block if present
            if content.startswith('```'):
                content = content.split('\n', 1)[1] if '\n' in content else content[3:]
                if content.endswith('```'):
                    content = content[:-3]
                content = content.strip()
            
            try:
                result = json.loads(content)
            except json.JSONDecodeError:
                logger.warning(f"Failed to parse Gemini receipt response as JSON: {content[:200]}")
                result = {
                    'tarih': None,
                    'tutar': 0,
                    'kdv_orani': 0,
                    'kdv_tutari': 0,
                    'vergi_no': None,
                    'satici_bilgisi': None,
                    'fis_no': None,
                    'kategori': 'DIGER',
                    'muhasebe_kodu': '770',
                    'para_birimi': 'TL',
                    'confidence_score': 0
                }
            
            result['raw_response'] = content
            return result
            
        except Exception as e:
            logger.error(f"Gemini receipt analysis failed: {str(e)}")
            raise Exception(f"Gemini receipt analysis failed: {str(e)}")

    def check_model_availability(self) -> bool:
        """Check if Gemini API is accessible"""
        try:
            # Simple test to check API key validity
            models = genai.list_models()
            return True
        except Exception as e:
            logger.error(f"Gemini availability check failed: {str(e)}")
            return False
    
    async def analyze_cv_for_job(
        self,
        cv_url: str,
        job_title: str,
        job_description: str,
        job_requirements: Optional[str] = None
    ) -> Dict:
        """
        Analyze CV against job posting using Gemini
        
        Args:
            cv_url: Presigned URL or accessible URL to CV file
            job_title: Job posting title
            job_description: Detailed job description
            job_requirements: Optional job requirements
            
        Returns:
            Dict containing analysis results with structure:
            {
                'analysis': str,
                'compatibility_score': int (0-100),
                'strengths': str,
                'weaknesses': str,
                'recommendations': str,
                'matched_skills': str,
                'missing_skills': str
            }
        """
        try:
            logger.info(f"Starting CV analysis for job: {job_title}")
            
            # Download CV from URL
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.get(cv_url)
                response.raise_for_status()
                cv_bytes = response.content
            
            logger.info(f"CV downloaded successfully, size: {len(cv_bytes)} bytes")
            
            # Extract text from CV (try PDF first)
            cv_text = ""
            try:
                pdf_reader = PdfReader(io.BytesIO(cv_bytes))
                cv_text = "\n".join([page.extract_text() for page in pdf_reader.pages])
                logger.info(f"Extracted {len(cv_text)} characters from PDF")
            except Exception as e:
                logger.warning(f"Failed to extract text from PDF: {str(e)}, will use vision API")
                # If PDF extraction fails, we'll use Gemini's vision capability
                cv_text = None
            
            # Build comprehensive job posting text
            job_posting = f"""# {job_title}

## İş Tanımı:
{job_description}
"""
            if job_requirements:
                job_posting += f"""
## Gereksinimler:
{job_requirements}
"""
            
            # Build analysis prompt
            prompt = f"""Sen bir İK uzmanısın. Aşağıdaki CV'yi verilen iş ilanına göre detaylı olarak analiz et.

{job_posting}

---

## GÖREV:
1. CV'yi iş ilanına göre değerlendir
2. Adayın güçlü ve zayıf yönlerini belirle
3. İş ilanındaki gereksinimlerle eşleşen ve eksik olan yetenekleri listele
4. 0-100 arası bir uyumluluk puanı ver
5. Aday için geliştirme önerileri sun

## ÇIKTI FORMATI (tam olarak bu formatta yanıt ver):

### GENEL DEĞERLENDİRME:
[Adayın iş ilanına genel uyumluluğu hakkında 3-4 cümlelik özet]

### UYUMLULUK PUANI:
[0-100 arası tam sayı] / 100

### GÜÇLÜ YÖNLER:
- [Güçlü yön 1]
- [Güçlü yön 2]
- [Güçlü yön 3]

### ZAYIF YÖNLER / EKSİKLİKLER:
- [Zayıf yön 1]
- [Zayıf yön 2]
- [Zayıf yön 3]

### EŞLEŞEN YETENEKLER:
- [Yetenek 1]
- [Yetenek 2]
- [Yetenek 3]

### EKSİK YETENEKLER:
- [Eksik yetenek 1]
- [Eksik yetenek 2]
- [Eksik yetenek 3]

### ÖNERİLER:
- [Öneri 1]
- [Öneri 2]
- [Öneri 3]

ÖNEMLI: Puanı objektif kriterlere göre ver. Yüksek puan vermek için acele etme."""

            # Generate analysis
            if cv_text:
                # Use text-based analysis
                full_prompt = f"{prompt}\n\n## ADAY CV METNİ:\n{cv_text}"
                response = self.model.generate_content(full_prompt)
            else:
                # Use vision-based analysis for image/non-extractable PDF
                image_part = {
                    "mime_type": "application/pdf",
                    "data": cv_bytes
                }
                response = self.model.generate_content([prompt, image_part])
            
            analysis_text = response.text.strip()
            logger.info("CV analysis completed successfully")
            
            # Parse the response to extract structured data
            result = self._parse_cv_analysis(analysis_text)
            
            return result
            
        except httpx.HTTPError as e:
            logger.error(f"Failed to download CV from URL: {str(e)}")
            raise Exception(f"CV indirilemedi: {str(e)}")
        except Exception as e:
            logger.error(f"CV analysis failed: {str(e)}")
            raise Exception(f"CV analizi başarısız: {str(e)}")
    
    def _parse_cv_analysis(self, analysis_text: str) -> Dict:
        """
        Parse structured CV analysis from Gemini response
        
        Args:
            analysis_text: Raw analysis text from Gemini
            
        Returns:
            Dict with parsed structure
        """
        result = {
            'analysis': analysis_text,
            'compatibility_score': 0,
            'strengths': None,
            'weaknesses': None,
            'recommendations': None,
            'matched_skills': None,
            'missing_skills': None
        }
        
        try:
            # Extract compatibility score
            score_patterns = [
                r'UYUMLULUK PUANI[:\s]*(\d+)',
                r'PUAN[:\s]*(\d+)',
                r'(\d+)\s*/\s*100'
            ]
            
            import re
            for pattern in score_patterns:
                match = re.search(pattern, analysis_text, re.IGNORECASE)
                if match:
                    score = int(match.group(1))
                    result['compatibility_score'] = min(max(score, 0), 100)  # Clamp between 0-100
                    break
            
            # Extract sections
            sections = {
                'strengths': [r'GÜÇLÜ YÖNLER:(.*?)(?=###|$)', r'STRENGTHS:(.*?)(?=###|$)'],
                'weaknesses': [r'ZAYIF YÖNLER[^:]*:(.*?)(?=###|$)', r'EKSİKLİKLER:(.*?)(?=###|$)', r'WEAKNESSES:(.*?)(?=###|$)'],
                'matched_skills': [r'EŞLEŞEN YETENEKLER:(.*?)(?=###|$)', r'MATCHED SKILLS:(.*?)(?=###|$)'],
                'missing_skills': [r'EKSİK YETENEKLER:(.*?)(?=###|$)', r'MISSING SKILLS:(.*?)(?=###|$)'],
                'recommendations': [r'ÖNERİLER:(.*?)(?=###|$)', r'RECOMMENDATIONS:(.*?)(?=###|$)']
            }
            
            for key, patterns in sections.items():
                for pattern in patterns:
                    match = re.search(pattern, analysis_text, re.IGNORECASE | re.DOTALL)
                    if match:
                        result[key] = match.group(1).strip()
                        break
            
            # If score is still 0, try to infer from text
            if result['compatibility_score'] == 0:
                # Look for keywords to estimate
                if any(word in analysis_text.lower() for word in ['mükemmel', 'çok uygun', 'excellent', 'perfect']):
                    result['compatibility_score'] = 85
                elif any(word in analysis_text.lower() for word in ['uygun', 'suitable', 'good match']):
                    result['compatibility_score'] = 70
                elif any(word in analysis_text.lower() for word in ['kısmen', 'partially', 'moderate']):
                    result['compatibility_score'] = 50
                else:
                    result['compatibility_score'] = 60  # Default moderate score
                    
                logger.warning(f"Could not extract exact score, using estimated score: {result['compatibility_score']}")
            
        except Exception as e:
            logger.error(f"Failed to parse CV analysis: {str(e)}")
            # Return raw analysis with default score if parsing fails
            if result['compatibility_score'] == 0:
                result['compatibility_score'] = 50
        
        return result

    def classify_service_ticket(self, subject: str, description: str = "") -> Dict:
        """
        Classify a service ticket using AI to suggest category, priority, and summary.
        """
        prompt = f"""Sen bir servis talep sınıflandırma asistanısın. Aşağıdaki servis talebini analiz et.

Konu: {subject}
Açıklama: {description}

Aşağıdaki formatta JSON döndür (sadece JSON, başka metin yok):
{{
  "classification": "Kısa özet (1 cümle)",
  "suggestedCategory": "ARIZA veya BAKIM veya GARANTI veya BILGI veya SIKAYET",
  "suggestedPriority": "LOW veya MEDIUM veya HIGH veya CRITICAL",
  "reasoning": "Neden bu kategori ve öncelik seçildi (1-2 cümle)"
}}

Kurallar:
- ARIZA: Cihaz çalışmıyor, bozuk, hata veriyor
- BAKIM: Periyodik bakım, temizlik, kontrol
- GARANTI: Garanti kapsamında talep, garanti sorgulama
- BILGI: Bilgi talebi, kullanım sorusu, teknik destek
- SIKAYET: Şikayet, memnuniyetsizlik
- CRITICAL: Üretim durdu, acil müdahale gerekiyor
- HIGH: Önemli sorun ama çalışma devam edebiliyor
- MEDIUM: Normal talep, rutin
- LOW: Bilgi talebi, düşük aciliyet"""

        try:
            logger.info("Classifying service ticket with Gemini")
            response = self.model.generate_content(prompt)
            content = response.text.strip()

            # Try to parse JSON from response
            import json
            # Remove markdown code block if present
            if content.startswith("```"):
                content = content.split("\n", 1)[1] if "\n" in content else content
                if content.endswith("```"):
                    content = content[:-3]
                content = content.strip()
            if content.startswith("json"):
                content = content[4:].strip()

            result = json.loads(content)
            logger.info(f"Ticket classified: {result.get('suggestedCategory')} / {result.get('suggestedPriority')}")
            return result

        except json.JSONDecodeError:
            logger.warning(f"Could not parse AI response as JSON: {content}")
            return {
                "classification": content[:200] if content else "Sınıflandırılamadı",
                "suggestedCategory": "BILGI",
                "suggestedPriority": "MEDIUM",
                "reasoning": "AI yanıtı parse edilemedi, varsayılan değerler atandı"
            }
        except Exception as e:
            logger.error(f"Ticket classification failed: {str(e)}")
            raise Exception(f"Ticket classification failed: {str(e)}")

    async def extract_cv_profile(self, cv_bytes: bytes, file_name: str) -> Dict:
        """
        Extract structured candidate profile from a CV file using Gemini.
        Returns a dict with: full_name, email, phone, experience_years,
        work_domain, education, skills, summary.
        """
        import json as _json
        import re as _re

        try:
            logger.info(f"Extracting candidate profile from: {file_name}")

            # Try to extract text from PDF
            cv_text = None
            try:
                pdf_reader = PdfReader(io.BytesIO(cv_bytes))
                cv_text = "\n".join([page.extract_text() or "" for page in pdf_reader.pages])
                logger.info(f"Extracted {len(cv_text)} chars from PDF")
            except Exception as e:
                logger.warning(f"PDF text extraction failed: {e}, using vision")

            prompt = """Sen bir İK uzmanı asistanısın. Sana verilen CV'den aşağıdaki bilgileri çıkar.

GÖREV: CV'yi analiz et ve şu JSON formatında yanıt ver (SADECE JSON, başka metin ekleme):

{
  "full_name": "Ad Soyad",
  "email": "email@example.com veya null",
  "phone": "+90 5XX XXX XX XX veya null",
  "experience_years": 3,
  "work_domain": "Yazılım Geliştirme / Muhasebe / Üretim vb.",
  "education": "En yüksek eğitim bilgisi (üniversite, bölüm, mezuniyet yılı)",
  "skills": "Virgülle ayrılmış temel yetenek/teknoloji listesi",
  "summary": "Bu aday hakkında 2-3 cümlelik profesyonel özet. Kim, ne yapıyor, ne tür deneyimi var."
}

Kurallar:
- experience_years: sadece tam sayı, bulunamazsa 0
- Tüm alanlar için bilgi bulunamazsa null kullan
- skills: en önemli 8-10 beceriyi virgülle ayır
- summary: 2-3 cümle, Türkçe yaz"""

            if cv_text and len(cv_text.strip()) > 50:
                full_prompt = f"{prompt}\n\nCV METNİ:\n{cv_text}"
                response = await self._generate_with_retry(full_prompt)
            else:
                image_part = {"mime_type": "application/pdf", "data": cv_bytes}
                response = await self._generate_with_retry([prompt, image_part])

            content = response.text.strip()
            logger.info("CV profile extraction completed")

            # Strip markdown code fences if present
            if "```" in content:
                content = _re.sub(r"```(?:json)?", "", content).strip()

            try:
                profile = _json.loads(content)
            except _json.JSONDecodeError:
                # Fallback: try to extract JSON object from the text
                json_match = _re.search(r'\{.*\}', content, _re.DOTALL)
                if json_match:
                    profile = _json.loads(json_match.group())
                else:
                    logger.warning("Could not parse profile JSON, using defaults")
                    profile = {}

            # Sanitize
            result = {
                "full_name": profile.get("full_name"),
                "email": profile.get("email"),
                "phone": profile.get("phone"),
                "experience_years": int(profile["experience_years"]) if profile.get("experience_years") else 0,
                "work_domain": profile.get("work_domain"),
                "education": profile.get("education"),
                "skills": profile.get("skills"),
                "summary": profile.get("summary"),
            }
            logger.info(f"Profile extracted for: {result.get('full_name')}")
            return result

        except Exception as e:
            logger.error(f"CV profile extraction failed: {str(e)}")
            raise Exception(f"CV profili çıkarılamadı: {str(e)}")

    async def match_candidates_to_job(
        self,
        candidates: list,
        job_title: str,
        job_description: Optional[str],
        job_requirements: Optional[str],
        limit: int = 10
    ) -> list:
        """
        Rank pool candidates against a job posting using stored text profiles.
        No CV re-reading — only uses extracted summaries stored in DB.
        Returns list of dicts: { candidate_id, match_score, match_reasoning }
        """
        import json as _json
        import re as _re

        if not candidates:
            return []

        # Build candidate list text
        candidates_text = ""
        for c in candidates:
            candidates_text += f"""
--- ADAY #{c['id']} ---
Ad Soyad: {c.get('full_name', 'Bilinmiyor')}
Deneyim: {c.get('experience_years', 0)} yıl
Çalışma Alanı: {c.get('work_domain', '-')}
Eğitim: {c.get('education', '-')}
Yetenekler: {c.get('skills', '-')}
Özet: {c.get('summary', '-')}
"""

        job_text = f"Pozisyon: {job_title}"
        if job_description:
            job_text += f"\nİş Tanımı: {job_description}"
        if job_requirements:
            job_text += f"\nGereksinimler: {job_requirements}"

        prompt = f"""Sen bir İK uzmanısın. Aşağıdaki iş ilanı için aday havuzundan en uygun adayları sırala.

İŞ İLANI:
{job_text}

ADAY HAVUZU:
{candidates_text}

GÖREV: Her aday için 0-100 arası uyumluluk puanı ver ve gerekçesini açıkla.
SADECE şu JSON formatında yanıt ver (başka metin ekleme):

[
  {{
    "candidate_id": 1,
    "match_score": 85,
    "match_reasoning": "Adayın 5 yıl backend deneyimi var ve gerekli tüm teknolojilere hakimdir."
  }},
  ...
]

Sadece ID'si {', '.join(str(c['id']) for c in candidates)} olan adayları dahil et.
Puanı yüksekten düşüğe sırala. En fazla {limit} aday döndür."""

        try:
            logger.info(f"Matching {len(candidates)} candidates against job: {job_title}")
            response = await self._generate_with_retry(prompt)
            content = response.text.strip()

            if "```" in content:
                content = _re.sub(r"```(?:json)?", "", content).strip()

            try:
                results = _json.loads(content)
            except _json.JSONDecodeError:
                json_match = _re.search(r'\[.*\]', content, _re.DOTALL)
                results = _json.loads(json_match.group()) if json_match else []

            # Sort descending by score and limit
            results = sorted(results, key=lambda x: x.get("match_score", 0), reverse=True)[:limit]
            logger.info(f"Matching completed, top score: {results[0]['match_score'] if results else 'N/A'}")
            return results

        except Exception as e:
            logger.error(f"Candidate matching failed: {str(e)}")
            raise Exception(f"Aday eşleştirme başarısız: {str(e)}")


# Singleton instance
gemini_service = GeminiService()
