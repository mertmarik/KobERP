import { useState, useEffect } from 'react';
import { 
  BriefcaseIcon,
  PlusIcon,
  SearchIcon,
  MapPinIcon,
  DollarSignIcon,
  ClockIcon,
  UsersIcon,
  XIcon,
  EditIcon,
  EyeIcon,
  CheckCircleIcon,
  XCircleIcon,
  AlertCircleIcon,
  CalendarIcon,
  MailIcon,
  PhoneIcon,
  FileTextIcon,
  TrashIcon,
  LoaderIcon,
  UploadIcon,
  DownloadIcon,
  RefreshCwIcon,
  Brain,
  DatabaseIcon,
  StarIcon,
  UserCheckIcon
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';

const JobPostingsPage = () => {
  const { accessToken } = useAuth();
  const API_BASE_URL = import.meta.env.VITE_API_JOB_POST_URL || 'http://localhost:8085/api';
  const AI_API_URL = import.meta.env.VITE_API_AI_URL || 'http://localhost:8004';

  const [jobPostings, setJobPostings] = useState([]);
  const [selectedJob, setSelectedJob] = useState(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isApplicationsModalOpen, setIsApplicationsModalOpen] = useState(false);
  const [applications, setApplications] = useState([]);
  const [isAddApplicationModalOpen, setIsAddApplicationModalOpen] = useState(false);
  const [selectedApplicationForCV, setSelectedApplicationForCV] = useState(null);
  const [cvFile, setCvFile] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [isRenameModalOpen, setIsRenameModalOpen] = useState(false);
  const [newCvFileName, setNewCvFileName] = useState('');
  const [isDeleteCVModalOpen, setIsDeleteCVModalOpen] = useState(false);
  const [cvToDelete, setCvToDelete] = useState(null);
  const [isCVAnalysisModalOpen, setIsCVAnalysisModalOpen] = useState(false);
  const [selectedCvForAnalysis, setSelectedCvForAnalysis] = useState(null);
  const [cvAnalysisResults, setCvAnalysisResults] = useState({}); // {applicationId: analysisData}
  const [analyzingCVId, setAnalyzingCVId] = useState(null); // Hangi CV analiz ediliyor

  // Tab navigation
  const [activeTab, setActiveTab] = useState('ilanlar'); // 'ilanlar' | 'havuz'

  // CV Havuzu state
  const [cvPool, setCvPool] = useState([]);
  const [isPoolLoading, setIsPoolLoading] = useState(false);
  const [poolFile, setPoolFile] = useState(null);
  const [isUploadingToPool, setIsUploadingToPool] = useState(false);
  const [isPoolMatchModalOpen, setIsPoolMatchModalOpen] = useState(false);
  const [poolMatchResults, setPoolMatchResults] = useState(null);
  const [isMatchingFromPool, setIsMatchingFromPool] = useState(false);
  const [matchingJob, setMatchingJob] = useState(null);
  
  const [formData, setFormData] = useState({
    postTitle: '',
    department: '',
    location: '',
    salary: '',
    jobType: '',
    publishDate: '',
    lastApplicationDate: '',
    jobDefinition: '',
    requiredSkills: '',
    postStatus: 'OPEN'
  });

  const [applicationFormData, setApplicationFormData] = useState({
    applicantName: '',
    applicantEmail: '',
    applicantPhone: '',
    yearsExperience: '',
    coverLetter: '',
    applicationStatus: 'PENDING'
  });

  // Fetch all job posts
  useEffect(() => {
    fetchJobPostings();
  }, []);

  // Fetch CV pool when tab changes to 'havuz'
  useEffect(() => {
    if (activeTab === 'havuz' && cvPool.length === 0) {
      fetchCVPool();
    }
  }, [activeTab]);

  const fetchJobPostings = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/job-posts`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!response.ok) throw new Error('İş ilanları yüklenemedi');

      const data = await response.json();
      setJobPostings(data);
    } catch (err) {
      setError(err.message);
      console.error('Fetch job posts error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const createJobPost = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    
    try {
      const payload = {
        postTitle: formData.postTitle,
        department: formData.department,
        location: formData.location,
        jobType: formData.jobType,
        publishDate: formData.publishDate,
        postStatus: formData.postStatus
      };

      if (formData.salary) payload.salary = formData.salary;
      if (formData.lastApplicationDate) payload.lastApplicationDate = formData.lastApplicationDate;
      if (formData.jobDefinition) payload.jobDefinition = formData.jobDefinition;
      if (formData.requiredSkills) payload.requiredSkills = formData.requiredSkills;

      console.log('Creating job post with payload:', payload);

      const response = await fetch(`${API_BASE_URL}/job-posts`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        console.error('Backend error:', errorData);
        throw new Error(errorData?.message || 'İş ilanı oluşturulamadı');
      }

      const newJob = await response.json();
      setJobPostings(prev => [...prev, newJob]);
      setSuccessMessage('İş ilanı başarıyla oluşturuldu');
      setIsAddModalOpen(false);
      resetForm();
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(err.message);
      console.error('Create job post error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const updateJobPost = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    
    try {
      const payload = {
        postTitle: formData.postTitle,
        department: formData.department,
        location: formData.location,
        jobType: formData.jobType,
        publishDate: formData.publishDate,
        postStatus: formData.postStatus
      };

      if (formData.salary) payload.salary = formData.salary;
      if (formData.lastApplicationDate) payload.lastApplicationDate = formData.lastApplicationDate;
      if (formData.jobDefinition) payload.jobDefinition = formData.jobDefinition;
      if (formData.requiredSkills) payload.requiredSkills = formData.requiredSkills;

      console.log('Updating job post with payload:', payload);

      const response = await fetch(`${API_BASE_URL}/job-posts/${selectedJob.id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        console.error('Backend error:', errorData);
        throw new Error(errorData?.message || 'İş ilanı güncellenemedi');
      }

      const updatedJob = await response.json();
      setJobPostings(prev => prev.map(job => job.id === updatedJob.id ? updatedJob : job));
      setSuccessMessage('İş ilanı başarıyla güncellendi');
      setIsEditMode(false);
      setIsDetailModalOpen(false);
      resetForm();
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(err.message);
      console.error('Update job post error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const deleteJobPost = async (id) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`${API_BASE_URL}/job-posts/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.message || 'İş ilanı silinemedi');
      }

      setJobPostings(prev => prev.filter(job => job.id !== id));
      setSuccessMessage('İş ilanı başarıyla silindi');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(err.message);
      console.error('Delete job post error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const updateJobStatus = async (id, newStatus) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`${API_BASE_URL}/job-posts/${id}/status`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ postStatus: newStatus })
      });

      if (!response.ok) throw new Error('Durum güncellenemedi');

      const updatedJob = await response.json();
      setJobPostings(prev => prev.map(job => job.id === updatedJob.id ? updatedJob : job));
      setSuccessMessage('İlan durumu güncellendi');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchApplications = async (jobPostId, job) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`${API_BASE_URL}/applications/job-post/${jobPostId}`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!response.ok) throw new Error('Başvurular yüklenemedi');

      const data = await response.json();
      setApplications(data);
      setSelectedJob(job); // CV yönetimi için job bilgisini set et
      setIsApplicationsModalOpen(true);
    } catch (err) {
      setError(err.message);
      console.error('Fetch applications error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const updateApplicationStatus = async (applicationId, newStatus, statusNotes = '') => {
    setIsLoading(true);
    setError(null);
    
    try {
      const endpoint = newStatus === 'ACCEPTED' 
        ? `${API_BASE_URL}/applications/${applicationId}/accept`
        : `${API_BASE_URL}/applications/${applicationId}/reject`;

      const response = await fetch(endpoint, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
          applicationStatus: newStatus,
          statusNotes 
        })
      });

      if (!response.ok) throw new Error('Başvuru durumu güncellenemedi');

      const updatedApp = await response.json();
      setApplications(prev => prev.map(app => app.id === updatedApp.id ? updatedApp : app));
      setSuccessMessage('Başvuru durumu güncellendi');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const createApplication = async (e) => {
    e.preventDefault();

    if (!selectedJob || !selectedJob.id) {
        setError('İş ilanı seçilmedi. Lütfen önce bir iş ilanı seçin.');
        return;
    }

    setIsLoading(true);
    setError(null);

    try {
        // 1. FormData Nesnesi Oluşturuyoruz
        const formData = new FormData();

        // 2. JSON Verisini Hazırlıyoruz (DTO)
        const applicationData = {
            jobPostingId: selectedJob.id,
            applicantName: applicationFormData.applicantName,
            applicantEmail: applicationFormData.applicantEmail,
            applicantPhone: applicationFormData.applicantPhone || null,
            yearsExperience: applicationFormData.yearsExperience ? parseFloat(applicationFormData.yearsExperience) : null,
            coverLetter: applicationFormData.coverLetter || null,
            applicationStatus: applicationFormData.applicationStatus || 'PENDING'
        };

        // 3. JSON verisini string'e çevirip 'application' anahtarı ile ekliyoruz
        // Backend'de @RequestPart("application") dediğimiz için isim aynı olmalı.
        formData.append('application', JSON.stringify(applicationData));

        // 4. Dosya varsa 'file' anahtarı ile ekliyoruz
        // Backend'de @RequestPart("file") dediğimiz için isim aynı olmalı.
        if (cvFile) {
            formData.append('file', cvFile);
        }

        // 5. İsteği Gönderiyoruz
        const response = await fetch(`${API_BASE_URL}/applications`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                // DİKKAT: 'Content-Type': 'application/json' BURADAN SİLİNDİ!
                // FormData gönderirken Content-Type header'ını tarayıcı otomatik ayarlar (boundary ekler).
                // Elle yazarsan hata alırsın.
            },
            body: formData // Body artık JSON string değil, formData nesnesi
        });

        if (!response.ok) {
            const errorText = await response.text(); // Bazen JSON dönmeyebilir, text olarak alalım
            let errorMessage = 'Başvuru oluşturulamadı';
            try {
                const errorJson = JSON.parse(errorText);
                errorMessage = errorJson.message || errorMessage;
            } catch (e) {
                errorMessage = errorText || errorMessage;
            }
            throw new Error(errorMessage);
        }

        const newApplication = await response.json();

        // NOT: 'uploadCV' çağrısını kaldırdık çünkü artık dosya yukarıdaki istekte gitti.
        
        setApplications(prev => [...prev, newApplication]);
        setSuccessMessage('Başvuru ve CV başarıyla gönderildi');
        setIsAddApplicationModalOpen(false);
        resetApplicationForm();
        setTimeout(() => setSuccessMessage(null), 3000);

    } catch (err) {
        setError(err.message);
        console.error('Create application error:', err);
    } finally {
        setIsLoading(false);
    }
};

  const downloadCV = async (jobPostId, fileName) => {
    if (!fileName) {
      setError('Dosya adı bulunamadı');
      return;
    }

    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`${API_BASE_URL}/cv/download/${jobPostId}/${encodeURIComponent(fileName)}`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!response.ok) throw new Error('CV indirilemedi');

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      setSuccessMessage('CV başarıyla indirildi');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(err.message);
      console.error('Download CV error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const renameCV = async () => {
    if (!newCvFileName.trim()) {
      setError('Dosya adı boş olamaz');
      return;
    }

    if (!selectedApplicationForCV || !selectedApplicationForCV.cvFileName || !selectedApplicationForCV.jobPostingId) {
      setError('CV dosyası bulunamadı');
      return;
    }

    setIsLoading(true);
    setError(null);
    
    try {
      const oldFileName = selectedApplicationForCV.cvFileName;
      const jobPostId = selectedApplicationForCV.jobPostingId;
      const response = await fetch(`${API_BASE_URL}/cv/rename/${jobPostId}/${encodeURIComponent(oldFileName)}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ newFileName: newCvFileName })
      });

      if (!response.ok) throw new Error('CV adı değiştirilemedi');

      const result = await response.json();
      setSuccessMessage('CV adı başarıyla değiştirildi');
      setIsRenameModalOpen(false);
      setNewCvFileName('');
      
      // Başvuruları yeniden yükle
      if (selectedJob) {
        await fetchApplications(selectedJob.id, selectedJob);
      }
      
      setSelectedApplicationForCV(null);
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(err.message);
      console.error('Rename CV error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const openDeleteCVModal = (jobPostId, fileName) => {
    if (!fileName) {
      setError('Dosya adı bulunamadı');
      return;
    }
    setCvToDelete({ jobPostId, fileName });
    setIsDeleteCVModalOpen(true);
  };

  const deleteCV = async () => {
    if (!cvToDelete) return;

    const { jobPostId, fileName } = cvToDelete;
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`${API_BASE_URL}/cv/${jobPostId}/${encodeURIComponent(fileName)}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!response.ok) throw new Error('CV silinemedi');

      setSuccessMessage('CV başarıyla silindi');
      setIsDeleteCVModalOpen(false);
      setCvToDelete(null);
      
      // Başvuruları yeniden yükle
      if (selectedJob) {
        await fetchApplications(selectedJob.id, selectedJob);
      }
      
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(err.message);
      console.error('Delete CV error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const openRenameModal = (application) => {
    setSelectedApplicationForCV(application);
    setNewCvFileName(application.cvFileName || '');
    setIsRenameModalOpen(true);
  };

  const analyzeCVWithJob = async (application) => {
    if (!selectedJob || !application.cvFileName) {
      setError('İş ilanı veya CV bilgisi bulunamadı');
      return;
    }

    // Validasyonlar
    if (!selectedJob.postTitle || selectedJob.postTitle.trim().length === 0) {
      setError('İş ilanı başlığı bulunamadı');
      return;
    }

    const jobDescription = selectedJob.jobDefinition || selectedJob.postTitle;
    if (jobDescription.length < 10) {
      setError('İş tanımı en az 10 karakter olmalıdır');
      return;
    }

    setAnalyzingCVId(application.id);
    setIsLoading(true);
    setError(null);

    try {
      // 1. Önce presigned URL al
      const presignedUrlResponse = await fetch(
        `${API_BASE_URL}/cv/presigned-url/${application.jobPostingId}/${encodeURIComponent(application.cvFileName)}`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`
          }
        }
      );

      if (!presignedUrlResponse.ok) {
        throw new Error('CV için presigned URL alınamadı');
      }

      const presignedUrlData = await presignedUrlResponse.json();
      console.log('Presigned URL received:', presignedUrlData);

      // 2. AI servise analiz isteği gönder
      const payload = {
        job_title: selectedJob.postTitle.trim(),
        job_description: jobDescription,
        job_requirements: selectedJob.requiredSkills || undefined,
        company_name: selectedJob.department || undefined,
        cv_url: presignedUrlData.url || presignedUrlData.presignedUrl,
        cv_file_name: application.cvFileName
      };

      // Debug log
      console.log('Sending CV analysis request:', JSON.stringify(payload, null, 2));

      const response = await fetch(`${AI_API_URL}/api/v1/analyze-cv`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        console.error('Backend validation error:', errorData);
        
        let errorMessage = 'CV analizi başarısız oldu';
        if (errorData?.detail) {
          if (Array.isArray(errorData.detail)) {
            // Pydantic validation errors
            errorMessage = errorData.detail.map(err => `${err.loc?.join('.')}: ${err.msg}`).join(', ');
          } else if (typeof errorData.detail === 'string') {
            errorMessage = errorData.detail;
          }
        }
        throw new Error(errorMessage);
      }

      const analysisData = await response.json();
      console.log('Analysis result:', analysisData);
      
      // Analiz sonucunu state'e kaydet
      setCvAnalysisResults(prev => ({
        ...prev,
        [application.id]: analysisData
      }));

      setSelectedCvForAnalysis({ ...application, analysis: analysisData });
      setIsCVAnalysisModalOpen(true);
      setSuccessMessage('CV başarıyla analiz edildi');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(err.message);
      console.error('CV analysis error:', err);
    } finally {
      setIsLoading(false);
      setAnalyzingCVId(null);
    }
  };

  const openCVAnalysisModal = (application) => {
    if (cvAnalysisResults[application.id]) {
      setSelectedCvForAnalysis({ ...application, analysis: cvAnalysisResults[application.id] });
      setIsCVAnalysisModalOpen(true);
    } else {
      setError('Bu başvuru için henüz analiz yapılmamış');
    }
  };

  // ───────────── CV HAVUZU ─────────────

  const fetchCVPool = async () => {
    setIsPoolLoading(true);
    try {
      const res = await fetch(`${AI_API_URL}/api/v1/cv-pool`, {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      if (!res.ok) throw new Error('CV havuzu yüklenemedi');
      const data = await res.json();
      setCvPool(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsPoolLoading(false);
    }
  };

  const uploadToPool = async () => {
    if (!poolFile) return;
    setIsUploadingToPool(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', poolFile);
      const res = await fetch(`${AI_API_URL}/api/v1/cv-pool/upload`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${accessToken}` },
        body: formData
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.detail || 'CV yüklenemedi');
      }
      const candidate = await res.json();
      setCvPool(prev => [candidate, ...prev]);
      setPoolFile(null);
      setSuccessMessage(`${candidate.full_name || 'Aday'} havuza eklendi`);
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsUploadingToPool(false);
    }
  };

  const deleteFromPool = async (id) => {
    try {
      const res = await fetch(`${AI_API_URL}/api/v1/cv-pool/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      if (!res.ok) throw new Error('Aday silinemedi');
      setCvPool(prev => prev.filter(c => c.id !== id));
      setSuccessMessage('Aday havuzdan kaldırıldı');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(err.message);
    }
  };

  const matchFromPool = async (job) => {
    setMatchingJob(job);
    setIsMatchingFromPool(true);
    setPoolMatchResults(null);
    setIsPoolMatchModalOpen(true);
    try {
      const res = await fetch(`${AI_API_URL}/api/v1/cv-pool/match-job`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          job_title: job.postTitle,
          job_description: job.jobDefinition || job.postTitle,
          job_requirements: job.requiredSkills || undefined,
          limit: 10
        })
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.detail || 'Eşleştirme başarısız');
      }
      const data = await res.json();
      setPoolMatchResults(data);
    } catch (err) {
      setError(err.message);
      setIsPoolMatchModalOpen(false);
    } finally {
      setIsMatchingFromPool(false);
    }
  };

  const renderMarkdown = (text) => {
    if (!text) return null;
    
    return text
      .split('\n')
      .map((line, idx) => {
        // Başlıklar
        if (line.startsWith('### ')) {
          return <h4 key={idx} style={{ fontSize: '16px', fontWeight: '600', color: '#e5e7eb', marginTop: '16px', marginBottom: '8px' }}>{line.replace('### ', '')}</h4>;
        }
        if (line.startsWith('## ')) {
          return <h3 key={idx} style={{ fontSize: '18px', fontWeight: '700', color: '#f3f4f6', marginTop: '20px', marginBottom: '10px' }}>{line.replace('## ', '')}</h3>;
        }
        if (line.startsWith('# ')) {
          return <h2 key={idx} style={{ fontSize: '20px', fontWeight: '700', color: 'white', marginTop: '24px', marginBottom: '12px' }}>{line.replace('# ', '')}</h2>;
        }
        
        // Kalın yazı **text**
        if (line.includes('**')) {
          const parts = line.split('**');
          return (
            <p key={idx} style={{ fontSize: '14px', color: '#d1d5db', lineHeight: '1.7', marginBottom: '8px' }}>
              {parts.map((part, i) => i % 2 === 1 ? <strong key={i} style={{ color: '#e5e7eb' }}>{part}</strong> : part)}
            </p>
          );
        }
        
        // Liste öğeleri
        if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
          return <li key={idx} style={{ fontSize: '14px', color: '#d1d5db', lineHeight: '1.7', marginLeft: '20px', marginBottom: '4px' }}>{line.trim().substring(2)}</li>;
        }
        
        // Boş satır
        if (line.trim() === '') {
          return <br key={idx} />;
        }
        
        // Normal paragraf
        return <p key={idx} style={{ fontSize: '14px', color: '#d1d5db', lineHeight: '1.7', marginBottom: '8px' }}>{line}</p>;
      });
  };

  const resetForm = () => {
    setFormData({
      postTitle: '',
      department: '',
      location: '',
      salary: '',
      jobType: '',
      publishDate: '',
      lastApplicationDate: '',
      jobDefinition: '',
      requiredSkills: '',
      postStatus: 'OPEN'
    });
  };

  const resetApplicationForm = () => {
    setApplicationFormData({
      applicantName: '',
      applicantEmail: '',
      applicantPhone: '',
      yearsExperience: '',
      coverLetter: '',
      applicationStatus: 'PENDING'
    });
    setCvFile(null);
  };

  const handleApplicationInputChange = (e) => {
    const { name, value } = e.target;
    setApplicationFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleCvFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // PDF veya DOC kontrolü
      const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
      if (!allowedTypes.includes(file.type)) {
        setError('Sadece PDF veya Word dosyaları yüklenebilir');
        e.target.value = '';
        return;
      }
      // Dosya boyutu kontrolü (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setError('Dosya boyutu 5MB\'dan küçük olmalıdır');
        e.target.value = '';
        return;
      }
      setCvFile(file);
    }
  };

  const openAddModal = () => {
    resetForm();
    setIsAddModalOpen(true);
  };

  const openEditMode = () => {
    if (selectedJob) {
      setFormData({
        postTitle: selectedJob.postTitle,
        department: selectedJob.department,
        location: selectedJob.location,
        salary: selectedJob.salary || '',
        jobType: selectedJob.jobType,
        publishDate: selectedJob.publishDate?.split('T')[0] || '',
        lastApplicationDate: selectedJob.lastApplicationDate?.split('T')[0] || '',
        jobDefinition: selectedJob.jobDefinition || '',
        requiredSkills: selectedJob.requiredSkills || '',
        postStatus: selectedJob.postStatus
      });
      setIsEditMode(true);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const openJobDetail = (job) => {
    setSelectedJob(job);
    setIsDetailModalOpen(true);
  };

  const formatDate = (date) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('tr-TR');
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      OPEN: { label: 'Açık', class: 'status-open', icon: CheckCircleIcon },
      PENDING: { label: 'Beklemede', class: 'status-pending', icon: AlertCircleIcon },
      CLOSED: { label: 'Kapalı', class: 'status-closed', icon: XCircleIcon }
    };
    const config = statusConfig[status] || statusConfig.OPEN;
    const Icon = config.icon;
    return (
      <span className={`status-badge ${config.class}`}>
        <Icon size={14} />
        {config.label}
      </span>
    );
  };

  const getApplicationStatusBadge = (status) => {
    const statusConfig = {
      PENDING: { label: 'Bekliyor', class: 'status-pending' },
      ACCEPTED: { label: 'Kabul', class: 'status-accepted' },
      REJECTED: { label: 'Red', class: 'status-rejected' }
    };
    const config = statusConfig[status] || statusConfig.PENDING;
    return <span className={`app-status-badge ${config.class}`}>{config.label}</span>;
  };

  const filteredJobs = jobPostings.filter(job => {
    const matchesSearch = job.postTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         job.department.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || job.postStatus === filterStatus.toUpperCase();
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="dashboard-root">
      <Sidebar />
      
      <div className="jobs-container">
        <header className="jobs-header">
          <div className="jobs-header__inner">
            <div className="jobs-header__left">
              <div className="jobs-header__icon">
                <BriefcaseIcon size={28} />
              </div>
              <div>
                <h1 className="jobs-title">İş İlanları</h1>
                <p className="jobs-subtitle">{jobPostings.length} aktif ilan</p>
              </div>
            </div>
          </div>
        </header>

        {error && (
          <div className="alert alert--error">
            <AlertCircleIcon size={20} />
            <span>{error}</span>
            <button onClick={() => setError(null)} className="alert-close">
              <XIcon size={16} />
            </button>
          </div>
        )}

        {successMessage && (
          <div className="alert alert--success">
            <CheckCircleIcon size={20} />
            <span>{successMessage}</span>
            <button onClick={() => setSuccessMessage(null)} className="alert-close">
              <XIcon size={16} />
            </button>
          </div>
        )}

        {/* Tab Navigation */}
        <div style={{ display: 'flex', gap: '4px', padding: '16px 24px 0', borderBottom: '1px solid rgba(255,255,255,0.08)', marginBottom: '0' }}>
          <button
            onClick={() => setActiveTab('ilanlar')}
            style={{
              display: 'flex', alignItems: 'center', gap: '8px',
              padding: '10px 20px', borderRadius: '8px 8px 0 0',
              border: 'none', cursor: 'pointer', fontSize: '14px', fontWeight: '600',
              background: activeTab === 'ilanlar' ? 'rgba(139,92,246,0.2)' : 'transparent',
              color: activeTab === 'ilanlar' ? '#a78bfa' : '#9ca3af',
              borderBottom: activeTab === 'ilanlar' ? '2px solid #8b5cf6' : '2px solid transparent',
              transition: 'all 0.2s'
            }}
          >
            <BriefcaseIcon size={16} />
            İş İlanları
          </button>
          <button
            onClick={() => setActiveTab('havuz')}
            style={{
              display: 'flex', alignItems: 'center', gap: '8px',
              padding: '10px 20px', borderRadius: '8px 8px 0 0',
              border: 'none', cursor: 'pointer', fontSize: '14px', fontWeight: '600',
              background: activeTab === 'havuz' ? 'rgba(139,92,246,0.2)' : 'transparent',
              color: activeTab === 'havuz' ? '#a78bfa' : '#9ca3af',
              borderBottom: activeTab === 'havuz' ? '2px solid #8b5cf6' : '2px solid transparent',
              transition: 'all 0.2s'
            }}
          >
            <DatabaseIcon size={16} />
            CV Havuzu
            {cvPool.length > 0 && (
              <span style={{ background: '#8b5cf6', color: 'white', borderRadius: '10px', padding: '1px 7px', fontSize: '11px' }}>
                {cvPool.length}
              </span>
            )}
          </button>
        </div>

        {activeTab === 'ilanlar' && (
        <main className="jobs-main">
          <div className="jobs-toolbar">
            <div className="jobs-search">
              <SearchIcon size={20} className="jobs-search__icon" />
              <input
                type="text"
                placeholder="İlan ara (en az 2 karakter)..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="jobs-search__input"
              />
            </div>
            <button onClick={openAddModal} className="btn-add-job" disabled={isLoading}>
              <PlusIcon size={20} />
              <span>Yeni İlan Ekle</span>
            </button>
          </div>

          <div className="jobs-filters">
            <button
              onClick={() => setFilterStatus('all')}
              className={`jobs-filter-btn ${filterStatus === 'all' ? 'active' : ''}`}
            >
              Tümü
            </button>
            <button
              onClick={() => setFilterStatus('open')}
              className={`jobs-filter-btn ${filterStatus === 'open' ? 'active' : ''}`}
            >
              Açık
            </button>
            <button
              onClick={() => setFilterStatus('pending')}
              className={`jobs-filter-btn ${filterStatus === 'pending' ? 'active' : ''}`}
            >
              Beklemede
            </button>
            <button
              onClick={() => setFilterStatus('closed')}
              className={`jobs-filter-btn ${filterStatus === 'closed' ? 'active' : ''}`}
            >
              Kapalı
            </button>
          </div>

          {isLoading && !jobPostings.length ? (
          <div className="loading-container">
            <LoaderIcon className="spinner-large" />
            <p>Yükleniyor...</p>
          </div>
        ) : (
          <div className="jobs-grid">
            {filteredJobs.map(job => (
              <div key={job.id} className="job-card" onClick={() => openJobDetail(job)}>
                <div className="job-card__header">
                  <div className="job-card__title-section">
                    <h3 className="job-card__title">{job.postTitle}</h3>
                    {getStatusBadge(job.postStatus)}
                  </div>
                  <div className="job-card__meta">
                    <span className="job-meta-item">
                      <BriefcaseIcon size={16} />
                      {job.department}
                    </span>
                    <span className="job-meta-item">
                      <MapPinIcon size={16} />
                      {job.location}
                    </span>
                  </div>
                </div>

                <div className="job-card__body">
                  <div className="job-info-grid">
                    {job.salary && (
                      <div className="job-info-item">
                        <DollarSignIcon size={16} />
                        <span>{job.salary}</span>
                      </div>
                    )}
                    <div className="job-info-item">
                      <ClockIcon size={16} />
                      <span>{job.jobType}</span>
                    </div>
                    <div className="job-info-item">
                      <CalendarIcon size={16} />
                      <span>{formatDate(job.publishDate)}</span>
                    </div>
                    <div className="job-info-item">
                      <UsersIcon size={16} />
                      <span>{job.applicationCount || 0} Başvuru</span>
                    </div>
                  </div>
                </div>

                <div className="job-card__footer">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      fetchApplications(job.id, job);
                    }}
                    className="btn-view-applications"
                  >
                    <EyeIcon size={16} />
                    Başvuruları Gör
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      matchFromPool(job);
                    }}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                      flex: '1', minWidth: '0',
                      padding: '10px 16px', borderRadius: '8px',
                      border: 'none', cursor: 'pointer', fontSize: '13px', fontWeight: '600',
                      background: 'linear-gradient(135deg, #7c3aed, #8b5cf6)',
                      color: 'white', transition: 'all 0.2s',
                      boxShadow: '0 2px 8px rgba(139,92,246,0.3)'
                    }}
                    onMouseOver={(e) => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 4px 16px rgba(139,92,246,0.5)'; }}
                    onMouseOut={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 2px 8px rgba(139,92,246,0.3)'; }}
                  >
                    <UserCheckIcon size={14} />
                    Havuzdan Eşleştir
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        </main>
        )}

        {/* CV HAVUZU TAB */}
        {activeTab === 'havuz' && (
        <main className="jobs-main">
          {/* Upload Area */}
          <div style={{
            background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '16px', padding: '24px', marginBottom: '24px'
          }}>
            <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#e5e7eb', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <UploadIcon size={20} color="#8b5cf6" />
              CV Yükle
            </h2>
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) setPoolFile(f); }}
              style={{
                border: `2px dashed ${poolFile ? '#8b5cf6' : 'rgba(255,255,255,0.15)'}`,
                borderRadius: '12px', padding: '32px', textAlign: 'center',
                cursor: 'pointer', transition: 'all 0.2s',
                background: poolFile ? 'rgba(139,92,246,0.05)' : 'transparent'
              }}
              onClick={() => document.getElementById('pool-file-input').click()}
            >
              <input
                id="pool-file-input"
                type="file"
                accept=".pdf,.doc,.docx"
                style={{ display: 'none' }}
                onChange={(e) => setPoolFile(e.target.files[0] || null)}
              />
              {poolFile ? (
                <div>
                  <FileTextIcon size={40} color="#8b5cf6" style={{ marginBottom: '8px' }} />
                  <p style={{ color: '#a78bfa', fontWeight: '600', fontSize: '15px' }}>{poolFile.name}</p>
                  <p style={{ color: '#6b7280', fontSize: '13px', marginTop: '4px' }}>
                    {(poolFile.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
              ) : (
                <div>
                  <UploadIcon size={40} color="#6b7280" style={{ marginBottom: '12px', margin: '0 auto 12px' }} />
                  <p style={{ color: '#9ca3af', fontWeight: '500', marginBottom: '4px' }}>
                    PDF, DOC veya DOCX sürükle & bırak
                  </p>
                  <p style={{ color: '#6b7280', fontSize: '13px' }}>veya tıklayarak seç (maks. 10MB)</p>
                </div>
              )}
            </div>
            {poolFile && (
              <div style={{ display: 'flex', gap: '12px', marginTop: '16px', justifyContent: 'flex-end' }}>
                <button
                  onClick={() => setPoolFile(null)}
                  style={{
                    padding: '10px 20px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.15)',
                    background: 'transparent', color: '#9ca3af', cursor: 'pointer', fontSize: '14px', fontWeight: '600'
                  }}
                >
                  İptal
                </button>
                <button
                  onClick={uploadToPool}
                  disabled={isUploadingToPool}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '8px',
                    padding: '10px 24px', borderRadius: '8px', border: 'none',
                    background: 'linear-gradient(135deg, #7c3aed, #8b5cf6)', color: 'white',
                    cursor: isUploadingToPool ? 'not-allowed' : 'pointer', fontSize: '14px', fontWeight: '600',
                    opacity: isUploadingToPool ? 0.7 : 1
                  }}
                >
                  {isUploadingToPool ? <LoaderIcon size={16} className="spinner" /> : <Brain size={16} />}
                  {isUploadingToPool ? 'AI Analiz Ediyor...' : 'Havuza Ekle'}
                </button>
              </div>
            )}
          </div>

          {/* Candidates List */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#e5e7eb', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <DatabaseIcon size={20} color="#8b5cf6" />
              Aday Havuzu ({cvPool.length} aday)
            </h2>
            <button
              onClick={fetchCVPool}
              disabled={isPoolLoading}
              style={{
                display: 'flex', alignItems: 'center', gap: '6px',
                padding: '8px 16px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.15)',
                background: 'transparent', color: '#9ca3af', cursor: 'pointer', fontSize: '13px', fontWeight: '500'
              }}
            >
              {isPoolLoading ? <LoaderIcon size={14} className="spinner" /> : <RefreshCwIcon size={14} />}
              Yenile
            </button>
          </div>

          {isPoolLoading && !cvPool.length ? (
            <div className="loading-container">
              <LoaderIcon className="spinner-large" />
              <p>Yükleniyor...</p>
            </div>
          ) : cvPool.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 24px', color: '#6b7280' }}>
              <DatabaseIcon size={48} style={{ margin: '0 auto 16px', opacity: 0.4 }} />
              <p style={{ fontSize: '16px', fontWeight: '500', marginBottom: '8px' }}>Havuz boş</p>
              <p style={{ fontSize: '14px' }}>Yukarıdan CV yükleyerek havuzu doldurun</p>
            </div>
          ) : (
            <div className="jobs-grid">
              {cvPool.map(candidate => (
                <div key={candidate.id} style={{
                  background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: '16px', padding: '20px', transition: 'all 0.2s'
                }}>
                  {/* Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                    <div>
                      <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#f3f4f6', marginBottom: '4px' }}>
                        {candidate.full_name || 'İsim Belirtilmemiş'}
                      </h3>
                      <p style={{ color: '#8b5cf6', fontSize: '13px', fontWeight: '500' }}>
                        {candidate.work_domain || '—'}
                      </p>
                    </div>
                    <button
                      onClick={() => { if (window.confirm('Bu adayı havuzdan kaldırmak istediğinizden emin misiniz?')) deleteFromPool(candidate.id); }}
                      style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#ef4444', padding: '4px' }}
                    >
                      <TrashIcon size={16} />
                    </button>
                  </div>

                  {/* Contact Info */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
                    {candidate.email && (
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: '#9ca3af' }}>
                        <MailIcon size={12} />{candidate.email}
                      </span>
                    )}
                    {candidate.phone && (
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: '#9ca3af' }}>
                        <PhoneIcon size={12} />{candidate.phone}
                      </span>
                    )}
                    {candidate.experience_years != null && (
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: '#9ca3af' }}>
                        <ClockIcon size={12} />{candidate.experience_years} yıl deneyim
                      </span>
                    )}
                  </div>

                  {/* Education */}
                  {candidate.education && (
                    <p style={{ fontSize: '12px', color: '#6b7280', marginBottom: '10px' }}>
                      🎓 {candidate.education}
                    </p>
                  )}

                  {/* Skills */}
                  {candidate.skills && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '12px' }}>
                      {candidate.skills.split(',').slice(0, 6).map((skill, i) => (
                        <span key={i} style={{
                          padding: '2px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: '500',
                          background: 'rgba(139,92,246,0.15)', color: '#a78bfa', border: '1px solid rgba(139,92,246,0.3)'
                        }}>
                          {skill.trim()}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* AI Summary */}
                  {candidate.summary && (
                    <div style={{
                      background: 'rgba(139,92,246,0.05)', border: '1px solid rgba(139,92,246,0.15)',
                      borderRadius: '8px', padding: '10px', marginBottom: '8px'
                    }}>
                      <p style={{ fontSize: '12px', color: '#9ca3af', display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
                        <Brain size={12} style={{ marginTop: '2px', color: '#8b5cf6', flexShrink: 0 }} />
                        {candidate.summary}
                      </p>
                    </div>
                  )}

                  <p style={{ fontSize: '11px', color: '#4b5563', marginTop: '8px', marginBottom: '10px' }}>
                    {candidate.cv_file_name}
                  </p>

                  {/* View / Download buttons */}
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      onClick={async () => {
                        try {
                          const res = await fetch(`${AI_API_URL}/api/v1/cv-pool/${candidate.id}/url`, {
                            headers: { 'Authorization': `Bearer ${accessToken}` }
                          });
                          if (!res.ok) throw new Error('URL alınamadı');
                          const { url } = await res.json();
                          window.open(url, '_blank', 'noopener,noreferrer');
                        } catch (err) { setError(err.message); }
                      }}
                      style={{
                        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px',
                        padding: '7px 0', borderRadius: '7px', border: '1px solid rgba(79,209,197,0.3)',
                        background: 'rgba(79,209,197,0.08)', color: '#5EEAD4',
                        cursor: 'pointer', fontSize: '12px', fontWeight: '600'
                      }}
                    >
                      <EyeIcon size={13} />
                      Görüntüle
                    </button>
                    <button
                      onClick={async () => {
                        try {
                          const res = await fetch(`${AI_API_URL}/api/v1/cv-pool/${candidate.id}/url`, {
                            headers: { 'Authorization': `Bearer ${accessToken}` }
                          });
                          if (!res.ok) throw new Error('URL alınamadı');
                          const { url, filename } = await res.json();
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = filename || 'cv';
                          a.target = '_blank';
                          a.click();
                        } catch (err) { setError(err.message); }
                      }}
                      style={{
                        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px',
                        padding: '7px 0', borderRadius: '7px', border: '1px solid rgba(139,92,246,0.3)',
                        background: 'rgba(139,92,246,0.08)', color: '#a78bfa',
                        cursor: 'pointer', fontSize: '12px', fontWeight: '600'
                      }}
                    >
                      <DownloadIcon size={13} />
                      İndir
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
        )}

      </div>

      {/* Pool Match Modal */}
      {isPoolMatchModalOpen && (
        <div className="modal-overlay" onClick={() => { if (!isMatchingFromPool) setIsPoolMatchModalOpen(false); }}>
          <div className="modal-content modal-content--large" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '760px' }}>
            <button
              onClick={() => setIsPoolMatchModalOpen(false)}
              className="modal-close-btn"
              disabled={isMatchingFromPool}
            >
              <XIcon size={24} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
              <div style={{ background: 'rgba(139,92,246,0.2)', borderRadius: '12px', padding: '10px' }}>
                <UserCheckIcon size={24} color="#a78bfa" />
              </div>
              <div>
                <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#f3f4f6' }}>
                  Havuzdan Eşleştir
                </h2>
                <p style={{ color: '#9ca3af', fontSize: '14px' }}>
                  {matchingJob?.postTitle}
                </p>
              </div>
            </div>

            {isMatchingFromPool && (
              <div style={{ textAlign: 'center', padding: '40px', color: '#9ca3af' }}>
                <LoaderIcon size={36} className="spinner-large" style={{ margin: '0 auto 16px' }} />
                <p style={{ fontSize: '15px' }}>AI havuzu analiz ediyor...</p>
              </div>
            )}

            {!isMatchingFromPool && poolMatchResults && (
              <div>
                <p style={{ color: '#9ca3af', fontSize: '14px', marginBottom: '16px' }}>
                  {poolMatchResults.total_candidates} aday değerlendirildi, en iyi {poolMatchResults.results?.length} eşleşme:
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '480px', overflowY: 'auto' }}>
                  {poolMatchResults.results?.map((result, idx) => (
                    <div key={result.candidate_id} style={{
                      background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
                      borderRadius: '12px', padding: '16px', display: 'flex', gap: '16px', alignItems: 'flex-start'
                    }}>
                      {/* Rank badge */}
                      <div style={{
                        minWidth: '40px', height: '40px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        background: idx === 0 ? 'linear-gradient(135deg, #f59e0b, #d97706)' : idx === 1 ? 'linear-gradient(135deg, #9ca3af, #6b7280)' : idx === 2 ? 'linear-gradient(135deg, #d97706, #92400e)' : 'rgba(139,92,246,0.2)',
                        color: 'white', fontWeight: '700', fontSize: '14px'
                      }}>
                        {idx + 1}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
                          <div>
                            <h4 style={{ fontSize: '15px', fontWeight: '700', color: '#f3f4f6' }}>{result.full_name || '—'}</h4>
                            <div style={{ display: 'flex', gap: '12px', marginTop: '2px' }}>
                              {result.email && <span style={{ fontSize: '12px', color: '#9ca3af', display: 'flex', alignItems: 'center', gap: '4px' }}><MailIcon size={11} />{result.email}</span>}
                              {result.phone && <span style={{ fontSize: '12px', color: '#9ca3af', display: 'flex', alignItems: 'center', gap: '4px' }}><PhoneIcon size={11} />{result.phone}</span>}
                            </div>
                          </div>
                          <div style={{
                            background: result.match_score >= 80 ? 'rgba(34,197,94,0.2)' : result.match_score >= 60 ? 'rgba(234,179,8,0.2)' : 'rgba(239,68,68,0.2)',
                            color: result.match_score >= 80 ? '#4ade80' : result.match_score >= 60 ? '#facc15' : '#f87171',
                            border: `1px solid ${result.match_score >= 80 ? 'rgba(34,197,94,0.4)' : result.match_score >= 60 ? 'rgba(234,179,8,0.4)' : 'rgba(239,68,68,0.4)'}`,
                            padding: '4px 12px', borderRadius: '20px', fontSize: '13px', fontWeight: '700', whiteSpace: 'nowrap'
                          }}>
                            <StarIcon size={11} style={{ verticalAlign: 'middle', marginRight: '3px' }} />
                            {result.match_score}%
                          </div>
                        </div>
                        {result.match_reasoning && (
                          <p style={{ fontSize: '13px', color: '#9ca3af', lineHeight: '1.5', marginTop: '6px' }}>
                            {result.match_reasoning}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                  {!poolMatchResults.results?.length && (
                    <p style={{ textAlign: 'center', color: '#6b7280', padding: '32px' }}>Eşleşen aday bulunamadı</p>
                  )}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
              <button
                onClick={() => setIsPoolMatchModalOpen(false)}
                style={{
                  padding: '10px 24px', borderRadius: '8px', border: 'none',
                  background: 'linear-gradient(135deg, #7c3aed, #8b5cf6)',
                  color: 'white', cursor: 'pointer', fontSize: '14px', fontWeight: '600'
                }}
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Job Detail Modal */}
        {isDetailModalOpen && selectedJob && (
          <div className="modal-overlay" onClick={() => setIsDetailModalOpen(false)}>
            <div className="modal-content modal-content--large" onClick={(e) => e.stopPropagation()}>
              <button
                onClick={() => setIsDetailModalOpen(false)}
                className="modal-close-btn"
              >
                <XIcon size={24} />
              </button>

              <div className="job-detail-header">
                <div className="job-detail-title-section">
                  <h2 className="job-detail-title">{selectedJob.postTitle}</h2>
                  {getStatusBadge(selectedJob.postStatus)}
                </div>
                <div className="job-detail-actions">
                  <button onClick={openEditMode} className="btn-edit-employee" disabled={isLoading}>
                    <EditIcon size={18} />
                    <span>Düzenle</span>
                  </button>
                  <button
                    onClick={() => {
                      if (window.confirm('Bu ilanı silmek istediğinizden emin misiniz?')) {
                        deleteJobPost(selectedJob.id);
                        setIsDetailModalOpen(false);
                      }
                    }}
                    className="btn-delete-employee"
                    disabled={isLoading}
                  >
                    <TrashIcon size={18} />
                    <span>Sil</span>
                  </button>
                </div>
              </div>

              <div className="job-detail-body">
                <div className="detail-section">
                  <h3 className="detail-section__title">İlan Bilgileri</h3>
                  <div className="detail-grid">
                    <div className="detail-item">
                      <div className="detail-item__icon">
                        <BriefcaseIcon size={18} />
                      </div>
                      <div className="detail-item__content">
                        <span className="detail-item__label">Departman</span>
                        <span className="detail-item__value">{selectedJob.department}</span>
                      </div>
                    </div>
                    <div className="detail-item">
                      <div className="detail-item__icon">
                        <MapPinIcon size={18} />
                      </div>
                      <div className="detail-item__content">
                        <span className="detail-item__label">Lokasyon</span>
                        <span className="detail-item__value">{selectedJob.location}</span>
                      </div>
                    </div>
                    {selectedJob.salary && (
                      <div className="detail-item">
                        <div className="detail-item__icon">
                          <DollarSignIcon size={18} />
                        </div>
                        <div className="detail-item__content">
                          <span className="detail-item__label">Maaş</span>
                          <span className="detail-item__value">{selectedJob.salary}</span>
                        </div>
                      </div>
                    )}
                    <div className="detail-item">
                      <div className="detail-item__icon">
                        <ClockIcon size={18} />
                      </div>
                      <div className="detail-item__content">
                        <span className="detail-item__label">Çalışma Tipi</span>
                        <span className="detail-item__value">{selectedJob.jobType}</span>
                      </div>
                    </div>
                    <div className="detail-item">
                      <div className="detail-item__icon">
                        <CalendarIcon size={18} />
                      </div>
                      <div className="detail-item__content">
                        <span className="detail-item__label">Yayın Tarihi</span>
                        <span className="detail-item__value">{formatDate(selectedJob.publishDate)}</span>
                      </div>
                    </div>
                    {selectedJob.lastApplicationDate && (
                      <div className="detail-item">
                        <div className="detail-item__icon">
                          <CalendarIcon size={18} />
                        </div>
                        <div className="detail-item__content">
                          <span className="detail-item__label">Son Başvuru</span>
                          <span className="detail-item__value">{formatDate(selectedJob.lastApplicationDate)}</span>
                        </div>
                      </div>
                    )}
                    <div className="detail-item">
                      <div className="detail-item__icon">
                        <UsersIcon size={18} />
                      </div>
                      <div className="detail-item__content">
                        <span className="detail-item__label">Başvuru Sayısı</span>
                        <span className="detail-item__value">{selectedJob.applicationCount || 0}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {selectedJob.jobDefinition && (
                  <div className="detail-section">
                    <h3 className="detail-section__title">İş Tanımı</h3>
                    <p className="detail-notes">{selectedJob.jobDefinition}</p>
                  </div>
                )}

                {selectedJob.requiredSkills && (
                  <div className="detail-section">
                    <h3 className="detail-section__title">Aranan Nitelikler</h3>
                    <p className="detail-notes">{selectedJob.requiredSkills}</p>
                  </div>
                )}

                <div className="detail-section">
                  <h3 className="detail-section__title">Durum Yönetimi</h3>
                  <div className="status-buttons">
                    <button
                      onClick={() => updateJobStatus(selectedJob.id, 'OPEN')}
                      className={`status-btn ${selectedJob.postStatus === 'OPEN' ? 'active' : ''}`}
                      disabled={isLoading}
                    >
                      <CheckCircleIcon size={16} />
                      Açık
                    </button>
                    <button
                      onClick={() => updateJobStatus(selectedJob.id, 'PENDING')}
                      className={`status-btn ${selectedJob.postStatus === 'PENDING' ? 'active' : ''}`}
                      disabled={isLoading}
                    >
                      <AlertCircleIcon size={16} />
                      Beklemede
                    </button>
                    <button
                      onClick={() => updateJobStatus(selectedJob.id, 'CLOSED')}
                      className={`status-btn ${selectedJob.postStatus === 'CLOSED' ? 'active' : ''}`}
                      disabled={isLoading}
                    >
                      <XCircleIcon size={16} />
                      Kapalı
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Add/Edit Modal */}
        {(isAddModalOpen || isEditMode) && (
          <div className="modal-overlay" onClick={() => { setIsAddModalOpen(false); setIsEditMode(false); }}>
            <div className="modal-content modal-content--large" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">
                  {isAddModalOpen ? 'Yeni İş İlanı' : 'İlanı Düzenle'}
                </h2>
                <button onClick={() => { setIsAddModalOpen(false); setIsEditMode(false); }} className="modal-close">
                  <XIcon size={24} />
                </button>
              </div>

              <form onSubmit={isAddModalOpen ? createJobPost : updateJobPost} className="modal-form">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">İlan Başlığı *</label>
                    <input
                      type="text"
                      name="postTitle"
                      value={formData.postTitle}
                      onChange={handleInputChange}
                      className="form-input"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Departman *</label>
                    <select
                      name="department"
                      value={formData.department}
                      onChange={handleInputChange}
                      className="form-input"
                      required
                    >
                      <option value="">Departman Seçin</option>
                      <option value="Üretim">Üretim</option>
                      <option value="Kalite Kontrol ve ARGE">Kalite Kontrol ve ARGE</option>
                      <option value="Lojistik">Lojistik</option>
                      <option value="Satış ve Pazarlama">Satış ve Pazarlama</option>
                      <option value="İnsan Kaynakları ve İdari İşler">İnsan Kaynakları ve İdari İşler</option>
                      <option value="IT">IT</option>
                      <option value="Finans ve Muhasebe">Finans ve Muhasebe</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Lokasyon *</label>
                    <input
                      type="text"
                      name="location"
                      value={formData.location}
                      onChange={handleInputChange}
                      className="form-input"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Maaş</label>
                    <input
                      type="text"
                      name="salary"
                      value={formData.salary}
                      onChange={handleInputChange}
                      className="form-input"
                      placeholder="Örn: 40.000 - 60.000 TL"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Çalışma Tipi *</label>
                    <input
                      type="text"
                      name="jobType"
                      value={formData.jobType}
                      onChange={handleInputChange}
                      className="form-input"
                      placeholder="Örn: Tam Zamanlı, Yarı Zamanlı"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Durum *</label>
                    <select
                      name="postStatus"
                      value={formData.postStatus}
                      onChange={handleInputChange}
                      className="form-input"
                      required
                    >
                      <option value="OPEN">Açık</option>
                      <option value="PENDING">Beklemede</option>
                      <option value="CLOSED">Kapalı</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Yayın Tarihi *</label>
                    <input
                      type="date"
                      name="publishDate"
                      value={formData.publishDate}
                      onChange={handleInputChange}
                      className="form-input"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Son Başvuru Tarihi</label>
                    <input
                      type="date"
                      name="lastApplicationDate"
                      value={formData.lastApplicationDate}
                      onChange={handleInputChange}
                      className="form-input"
                    />
                  </div>

                  <div className="form-group form-group--full">
                    <label className="form-label">İş Tanımı</label>
                    <textarea
                      name="jobDefinition"
                      value={formData.jobDefinition}
                      onChange={handleInputChange}
                      className="form-input"
                      rows="4"
                      placeholder="Pozisyon hakkında detaylı bilgi..."
                    />
                  </div>

                  <div className="form-group form-group--full">
                    <label className="form-label">Aranan Nitelikler</label>
                    <textarea
                      name="requiredSkills"
                      value={formData.requiredSkills}
                      onChange={handleInputChange}
                      className="form-input"
                      rows="4"
                      placeholder="Gerekli beceriler, deneyim vb..."
                    />
                  </div>
                </div>

                <div className="modal-actions">
                  <button
                    type="button"
                    onClick={() => { setIsAddModalOpen(false); setIsEditMode(false); }}
                    className="btn-cancel"
                    disabled={isLoading}
                  >
                    İptal
                  </button>
                  <button type="submit" className="btn-primary" disabled={isLoading}>
                    {isLoading ? (
                      <>
                        <LoaderIcon className="spinner" />
                        <span>Kaydediliyor...</span>
                      </>
                    ) : (
                      <span>{isAddModalOpen ? 'İlan Oluştur' : 'Güncelle'}</span>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Applications Modal */}
        {isApplicationsModalOpen && (
          <div className="modal-overlay" onClick={() => setIsApplicationsModalOpen(false)}>
            <div className="modal-content modal-content--large" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <h2 className="modal-title" style={{ margin: 0 }}>Başvurular ({applications.length})</h2>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsAddApplicationModalOpen(true);
                    }} 
                    style={{ 
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '8px 16px',
                      fontSize: '14px',
                      fontWeight: '500',
                      color: 'white',
                      backgroundColor: '#10b981',
                      border: 'none',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      transition: 'all 0.2s'
                    }}
                    disabled={isLoading}
                    onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#059669'}
                    onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#10b981'}
                  >
                    <PlusIcon size={16} />
                    <span>Başvuru Ekle</span>
                  </button>
                </div>
                <button onClick={() => setIsApplicationsModalOpen(false)} className="modal-close">
                  <XIcon size={24} />
                </button>
              </div>

              <div className="applications-list">
                {applications.length === 0 ? (
                  <div className="empty-state">
                    <UsersIcon size={48} />
                    <p>Henüz başvuru yok</p>
                  </div>
                ) : (
                  applications.map(app => (
                    <div key={app.id} className="application-card">
                      <div className="application-card__header">
                        <div className="application-card__info">
                          <h3 className="application-card__name">{app.applicantName}</h3>
                          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                            {getApplicationStatusBadge(app.applicationStatus)}
                            {cvAnalysisResults[app.id] && (
                              <span 
                                style={{ 
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  padding: '4px 10px',
                                  fontSize: '12px',
                                  fontWeight: '600',
                                  color: 'white',
                                  background: cvAnalysisResults[app.id].compatibility_score >= 70 ? '#10b981' : cvAnalysisResults[app.id].compatibility_score >= 50 ? '#f59e0b' : '#ef4444',
                                  borderRadius: '12px',
                                  cursor: 'pointer'
                                }}
                                onClick={() => openCVAnalysisModal(app)}
                                title="Analiz detaylarını görüntüle"
                              >
                                <Brain size={12} />
                                {cvAnalysisResults[app.id].compatibility_score} Puan
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="application-card__date">{formatDate(app.appliedAt)}</span>
                      </div>

                      <div className="application-card__body">
                        <div className="application-info">
                          <div className="application-info-item">
                            <MailIcon size={16} />
                            <span>{app.applicantEmail}</span>
                          </div>
                          {app.applicantPhone && (
                            <div className="application-info-item">
                              <PhoneIcon size={16} />
                              <span>{app.applicantPhone}</span>
                            </div>
                          )}
                          {app.yearsExperience && (
                            <div className="application-info-item">
                              <BriefcaseIcon size={16} />
                              <span>{app.yearsExperience} yıl deneyim</span>
                            </div>
                          )}
                          {app.cvFilePath && (
                            <div className="application-info-item">
                              <FileTextIcon size={16} />
                              <span>{app.cvFilePath}</span>
                            </div>
                          )}
                        </div>

                        {app.coverLetter && (
                          <div className="application-cover-letter">
                            <strong>Ön Yazı:</strong>
                            <p>{app.coverLetter}</p>
                          </div>
                        )}

                        {app.statusNotes && (
                          <div className="application-notes">
                            <strong>Notlar:</strong>
                            <p>{app.statusNotes}</p>
                          </div>
                        )}

                        {/* CV Yönetim Butonları */}
                        {app.cvFileName && app.jobPostingId && (
                          <div className="cv-management-actions" style={{ marginTop: '12px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            <button
                              onClick={() => downloadCV(app.jobPostingId, app.cvFileName)}
                              className="btn-cv-action"
                              style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', fontSize: '13px', background: '#10b981', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
                              disabled={isLoading}
                              title="CV İndir"
                            >
                              <DownloadIcon size={14} />
                              İndir
                            </button>
                            <button
                              onClick={() => openRenameModal(app)}
                              className="btn-cv-action"
                              style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', fontSize: '13px', background: '#3b82f6', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
                              disabled={isLoading}
                              title="CV Adını Değiştir"
                            >
                              <RefreshCwIcon size={14} />
                              Yeniden Adlandır
                            </button>
                            <button
                              onClick={() => openDeleteCVModal(app.jobPostingId, app.cvFileName)}
                              className="btn-cv-action"
                              style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', fontSize: '13px', background: '#ef4444', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
                              disabled={isLoading}
                              title="CV Sil"
                            >
                              <TrashIcon size={14} />
                              Sil
                            </button>
                            <button
                              onClick={() => analyzeCVWithJob(app)}
                              className="btn-cv-action"
                              style={{ 
                                display: 'flex', 
                                alignItems: 'center', 
                                gap: '6px', 
                                padding: '6px 12px', 
                                fontSize: '13px', 
                                background: analyzingCVId === app.id ? '#6d28d9' : '#8b5cf6', 
                                color: 'white', 
                                border: 'none', 
                                borderRadius: '6px', 
                                cursor: analyzingCVId === app.id ? 'wait' : 'pointer',
                                opacity: analyzingCVId === app.id ? 0.8 : 1
                              }}
                              disabled={isLoading || analyzingCVId === app.id}
                              title="CV'yi İş İlanına Göre Analiz Et"
                            >
                              {analyzingCVId === app.id ? (
                                <>
                                  <LoaderIcon size={14} className="spinner" />
                                  <span>Analiz Ediliyor...</span>
                                </>
                              ) : (
                                <>
                                  <Brain size={14} />
                                  {cvAnalysisResults[app.id] ? 'Yeniden Analiz' : 'Analiz Et'}
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </div>

                      {app.applicationStatus === 'PENDING' && (
                        <div className="application-card__actions">
                          <button
                            onClick={() => updateApplicationStatus(app.id, 'ACCEPTED')}
                            className="btn-accept"
                            disabled={isLoading}
                          >
                            <CheckCircleIcon size={16} />
                            Kabul Et
                          </button>
                          <button
                            onClick={() => updateApplicationStatus(app.id, 'REJECTED')}
                            className="btn-reject"
                            disabled={isLoading}
                          >
                            <XCircleIcon size={16} />
                            Reddet
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* Add Application Modal */}
        {isAddApplicationModalOpen && (
          <div className="modal-overlay" onClick={() => setIsAddApplicationModalOpen(false)}>
            <div className="modal-content modal-content--large" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">Yeni Başvuru Ekle</h2>
                <button onClick={() => setIsAddApplicationModalOpen(false)} className="modal-close">
                  <XIcon size={24} />
                </button>
              </div>

              <form onSubmit={createApplication} className="modal-form">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Başvuran Adı *</label>
                    <input
                      type="text"
                      name="applicantName"
                      value={applicationFormData.applicantName}
                      onChange={handleApplicationInputChange}
                      className="form-input"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">E-posta *</label>
                    <input
                      type="email"
                      name="applicantEmail"
                      value={applicationFormData.applicantEmail}
                      onChange={handleApplicationInputChange}
                      className="form-input"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Telefon</label>
                    <input
                      type="tel"
                      name="applicantPhone"
                      value={applicationFormData.applicantPhone}
                      onChange={handleApplicationInputChange}
                      className="form-input"
                      placeholder="+90 5XX XXX XX XX"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Deneyim (Yıl)</label>
                    <input
                      type="number"
                      name="yearsExperience"
                      value={applicationFormData.yearsExperience}
                      onChange={handleApplicationInputChange}
                      className="form-input"
                      min="0"
                      step="0.5"
                      placeholder="Örn: 3"
                    />
                  </div>

                  <div className="form-group form-group--full">
                    <label className="form-label">CV Yükle</label>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      onChange={handleCvFileChange}
                      className="form-input"
                      style={{ padding: '8px' }}
                    />
                    {cvFile && (
                      <p style={{ marginTop: '8px', fontSize: '14px', color: '#10b981' }}>
                        <FileTextIcon size={16} style={{ display: 'inline', marginRight: '6px' }} />
                        {cvFile.name} ({(cvFile.size / 1024).toFixed(2)} KB)
                      </p>
                    )}
                    <small style={{ display: 'block', marginTop: '6px', color: '#6b7280' }}>
                      PDF veya Word formatında, maksimum 5MB
                    </small>
                  </div>

                  <div className="form-group form-group--full">
                    <label className="form-label">Ön Yazı</label>
                    <textarea
                      name="coverLetter"
                      value={applicationFormData.coverLetter}
                      onChange={handleApplicationInputChange}
                      className="form-input"
                      rows="5"
                      placeholder="Başvurunuz hakkında bilgi..."
                    />
                  </div>
                </div>

                <div className="modal-actions">
                  <button
                    type="button"
                    onClick={() => setIsAddApplicationModalOpen(false)}
                    className="btn-cancel"
                    disabled={isLoading}
                  >
                    İptal
                  </button>
                  <button type="submit" className="btn-primary" disabled={isLoading}>
                    {isLoading ? (
                      <>
                        <LoaderIcon className="spinner" />
                        <span>Kaydediliyor...</span>
                      </>
                    ) : (
                      <>
                        <UploadIcon size={18} />
                        <span>Başvuru Oluştur</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* CV Rename Modal */}
        {isRenameModalOpen && selectedApplicationForCV && (
          <div className="modal-overlay" onClick={() => setIsRenameModalOpen(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '500px' }}>
              <div className="modal-header">
                <h2 className="modal-title">CV Adını Değiştir</h2>
                <button onClick={() => setIsRenameModalOpen(false)} className="modal-close">
                  <XIcon size={24} />
                </button>
              </div>

              <div style={{ padding: '20px' }}>
                <div className="form-group">
                  <label className="form-label">Yeni Dosya Adı</label>
                  <input
                    type="text"
                    value={newCvFileName}
                    onChange={(e) => setNewCvFileName(e.target.value)}
                    className="form-input"
                    placeholder="yeni-cv-adi.pdf"
                  />
                  <small style={{ display: 'block', marginTop: '6px', color: '#6b7280' }}>
                    Mevcut: {selectedApplicationForCV.cvFileName}
                  </small>
                </div>

                <div className="modal-actions" style={{ marginTop: '20px' }}>
                  <button
                    type="button"
                    onClick={() => setIsRenameModalOpen(false)}
                    className="btn-cancel"
                    disabled={isLoading}
                  >
                    İptal
                  </button>
                  <button 
                    onClick={() => renameCV()} 
                    className="btn-primary" 
                    disabled={isLoading || !newCvFileName.trim()}
                  >
                    {isLoading ? (
                      <>
                        <LoaderIcon className="spinner" />
                        <span>Değiştiriliyor...</span>
                      </>
                    ) : (
                      <>
                        <RefreshCwIcon size={18} />
                        <span>Değiştir</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* CV Delete Confirmation Modal */}
        {isDeleteCVModalOpen && cvToDelete && (
          <div className="modal-overlay" onClick={() => setIsDeleteCVModalOpen(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '450px' }}>
              <div className="modal-header">
                <h2 className="modal-title" style={{ color: '#ef4444', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <AlertCircleIcon size={24} />
                  CV Dosyasını Sil
                </h2>
                <button onClick={() => setIsDeleteCVModalOpen(false)} className="modal-close">
                  <XIcon size={24} />
                </button>
              </div>

              <div style={{ padding: '20px' }}>
                <p style={{ fontSize: '15px', color: '#4b5563', marginBottom: '16px' }}>
                  <strong style={{ color: '#6b7280' }}>{cvToDelete.fileName}</strong> dosyasını silmek istediğinizden emin misiniz?
                </p>
                <p style={{ fontSize: '14px', color: '#6b7280' }}>
                  Bu işlem geri alınamaz.
                </p>

                <div className="modal-actions" style={{ marginTop: '24px' }}>
                  <button
                    type="button"
                    onClick={() => setIsDeleteCVModalOpen(false)}
                    className="btn-cancel"
                    disabled={isLoading}
                    style={{ flex: 1 }}
                  >
                    İptal
                  </button>
                  <button 
                    onClick={() => deleteCV()} 
                    className="btn-delete-employee"
                    disabled={isLoading}
                    style={{ flex: 1 }}
                  >
                    {isLoading ? (
                      <>
                        <LoaderIcon className="spinner" />
                        <span>Siliniyor...</span>
                      </>
                    ) : (
                      <>
                        <TrashIcon size={18} />
                        <span>Sil</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* CV Analysis Result Modal */}
        {isCVAnalysisModalOpen && selectedCvForAnalysis && selectedCvForAnalysis.analysis && (
          <div className="modal-overlay" onClick={() => setIsCVAnalysisModalOpen(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '1000px', maxHeight: '90vh', overflow: 'auto', background: '#1a1a2e' }}>
              <div style={{ position: 'sticky', top: 0, background: '#1a1a2e', zIndex: 10, padding: '20px 24px', borderBottom: '1px solid rgba(139, 92, 246, 0.2)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <h2 style={{ display: 'flex', alignItems: 'center', gap: '12px', color: 'white', fontSize: '22px', fontWeight: '600', margin: 0 }}>
                    <Brain size={28} style={{ color: '#8b5cf6' }} />
                    CV Analiz Raporu
                  </h2>
                  <button 
                    onClick={() => setIsCVAnalysisModalOpen(false)} 
                    style={{ 
                      background: 'transparent', 
                      border: 'none', 
                      color: '#9ca3af', 
                      cursor: 'pointer',
                      padding: '8px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: '6px',
                      transition: 'all 0.2s'
                    }}
                    onMouseOver={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.1)'; e.currentTarget.style.color = 'white'; }}
                    onMouseOut={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#9ca3af'; }}
                  >
                    <XIcon size={24} />
                  </button>
                </div>
              </div>

              <div style={{ padding: '24px', background: '#1a1a2e' }}>
                {/* Başvuran Bilgileri */}
                <div style={{ marginBottom: '24px', padding: '20px', background: 'rgba(139, 92, 246, 0.1)', borderRadius: '12px', border: '1px solid rgba(139, 92, 246, 0.2)' }}>
                  <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '16px', color: 'white' }}>
                    👤 {selectedCvForAnalysis.applicantName}
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
                    <div>
                      <span style={{ fontSize: '13px', color: '#9ca3af', display: 'block', marginBottom: '4px' }}>E-posta</span>
                      <p style={{ fontSize: '14px', fontWeight: '500', color: '#e5e7eb', margin: 0 }}>{selectedCvForAnalysis.applicantEmail}</p>
                    </div>
                    {selectedCvForAnalysis.applicantPhone && (
                      <div>
                        <span style={{ fontSize: '13px', color: '#9ca3af', display: 'block', marginBottom: '4px' }}>Telefon</span>
                        <p style={{ fontSize: '14px', fontWeight: '500', color: '#e5e7eb', margin: 0 }}>{selectedCvForAnalysis.applicantPhone}</p>
                      </div>
                    )}
                    {selectedCvForAnalysis.yearsExperience && (
                      <div>
                        <span style={{ fontSize: '13px', color: '#9ca3af', display: 'block', marginBottom: '4px' }}>Deneyim</span>
                        <p style={{ fontSize: '14px', fontWeight: '500', color: '#e5e7eb', margin: 0 }}>{selectedCvForAnalysis.yearsExperience} yıl</p>
                      </div>
                    )}
                    <div>
                      <span style={{ fontSize: '13px', color: '#9ca3af', display: 'block', marginBottom: '4px' }}>CV Dosyası</span>
                      <p style={{ fontSize: '14px', fontWeight: '500', color: '#e5e7eb', margin: 0 }}>{selectedCvForAnalysis.cvFileName}</p>
                    </div>
                  </div>
                </div>

                {/* Uyumluluk Puanı */}
                <div style={{ marginBottom: '24px', padding: '32px', background: 'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)', borderRadius: '16px', textAlign: 'center', boxShadow: '0 8px 32px rgba(139, 92, 246, 0.3)' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: '600', color: 'rgba(255,255,255,0.9)', marginBottom: '12px' }}>Uyumluluk Skoru</h3>
                  <div style={{ fontSize: '56px', fontWeight: '700', color: 'white', letterSpacing: '-2px' }}>
                    {selectedCvForAnalysis.analysis.compatibility_score}
                    <span style={{ fontSize: '28px', fontWeight: '500', opacity: 0.8 }}>/100</span>
                  </div>
                  <p style={{ fontSize: '15px', color: 'rgba(255,255,255,0.8)', marginTop: '12px', fontWeight: '500' }}>
                    {selectedCvForAnalysis.analysis.compatibility_score >= 80 ? '🌟 Mükemmel Eşleşme' :
                     selectedCvForAnalysis.analysis.compatibility_score >= 70 ? '✨ Çok İyi Eşleşme' :
                     selectedCvForAnalysis.analysis.compatibility_score >= 60 ? '👍 İyi Eşleşme' :
                     selectedCvForAnalysis.analysis.compatibility_score >= 50 ? '⚡ Orta Eşleşme' : '⚠️ Düşük Eşleşme'}
                  </p>
                </div>

                {/* Özet Bilgiler */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px', marginBottom: '24px' }}>
                  {selectedCvForAnalysis.analysis.strengths && (
                    <div style={{ padding: '20px', background: 'rgba(16, 185, 129, 0.1)', borderLeft: '4px solid #10b981', borderRadius: '12px' }}>
                      <h4 style={{ fontSize: '15px', fontWeight: '600', color: '#10b981', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <CheckCircleIcon size={18} />
                        Güçlü Yönler
                      </h4>
                      <p style={{ fontSize: '14px', color: '#d1fae5', lineHeight: '1.6', margin: 0 }}>{selectedCvForAnalysis.analysis.strengths}</p>
                    </div>
                  )}
                  
                  {selectedCvForAnalysis.analysis.weaknesses && (
                    <div style={{ padding: '20px', background: 'rgba(239, 68, 68, 0.1)', borderLeft: '4px solid #ef4444', borderRadius: '12px' }}>
                      <h4 style={{ fontSize: '15px', fontWeight: '600', color: '#f87171', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <AlertCircleIcon size={18} />
                        Gelişim Alanları
                      </h4>
                      <p style={{ fontSize: '14px', color: '#fecaca', lineHeight: '1.6', margin: 0 }}>{selectedCvForAnalysis.analysis.weaknesses}</p>
                    </div>
                  )}
                </div>

                {/* Yetenekler */}
                {(selectedCvForAnalysis.analysis.matched_skills || selectedCvForAnalysis.analysis.missing_skills) && (
                  <div style={{ marginBottom: '24px', padding: '20px', background: 'rgba(255,255,255,0.03)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
                      {selectedCvForAnalysis.analysis.matched_skills && (
                        <div>
                          <h4 style={{ fontSize: '16px', fontWeight: '600', color: 'white', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            ✅ Eşleşen Yetenekler
                          </h4>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                            {selectedCvForAnalysis.analysis.matched_skills.split(',').map((skill, idx) => (
                              <span key={idx} style={{ padding: '8px 14px', background: 'rgba(16, 185, 129, 0.2)', color: '#6ee7b7', fontSize: '13px', borderRadius: '20px', fontWeight: '500', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
                                {skill.trim()}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {selectedCvForAnalysis.analysis.missing_skills && (
                        <div>
                          <h4 style={{ fontSize: '16px', fontWeight: '600', color: 'white', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            ❌ Eksik Yetenekler
                          </h4>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                            {selectedCvForAnalysis.analysis.missing_skills.split(',').map((skill, idx) => (
                              <span key={idx} style={{ padding: '8px 14px', background: 'rgba(239, 68, 68, 0.2)', color: '#fca5a5', fontSize: '13px', borderRadius: '20px', fontWeight: '500', border: '1px solid rgba(239, 68, 68, 0.3)' }}>
                                {skill.trim()}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Öneriler */}
                {selectedCvForAnalysis.analysis.recommendations && (
                  <div style={{ marginBottom: '24px', padding: '20px', background: 'rgba(59, 130, 246, 0.1)', borderLeft: '4px solid #3b82f6', borderRadius: '12px' }}>
                    <h4 style={{ fontSize: '16px', fontWeight: '600', color: '#60a5fa', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>💡 Öneriler</h4>
                    <p style={{ fontSize: '14px', color: '#bfdbfe', lineHeight: '1.7', margin: 0 }}>{selectedCvForAnalysis.analysis.recommendations}</p>
                  </div>
                )}

                {/* Detaylı Analiz */}
                <div style={{ marginTop: '24px' }}>
                  <h4 style={{ fontSize: '18px', fontWeight: '600', color: 'white', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    📋 Detaylı Analiz Raporu
                  </h4>
                  <div style={{ padding: '24px', background: 'rgba(255,255,255,0.03)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
                    <div style={{ color: '#d1d5db', lineHeight: '1.8' }}>
                      {renderMarkdown(selectedCvForAnalysis.analysis.analysis)}
                    </div>
                  </div>
                </div>

                {/* Analiz Bilgileri */}
                <div style={{ marginTop: '20px', padding: '14px 18px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', fontSize: '12px', color: '#6b7280', border: '1px solid rgba(255,255,255,0.05)' }}>
                  <strong style={{ color: '#9ca3af' }}>Analiz ID:</strong> <span style={{ color: '#6b7280', fontFamily: 'monospace' }}>{selectedCvForAnalysis.analysis.analysis_id}</span>
                </div>
              </div>

              <div style={{ position: 'sticky', bottom: 0, background: '#1a1a2e', borderTop: '1px solid rgba(139, 92, 246, 0.2)', padding: '20px 24px' }}>
                <button
                  onClick={() => setIsCVAnalysisModalOpen(false)}
                  style={{
                    width: '100%',
                    padding: '14px',
                    background: 'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '10px',
                    fontSize: '15px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    boxShadow: '0 4px 16px rgba(139, 92, 246, 0.3)'
                  }}
                  onMouseOver={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 6px 24px rgba(139, 92, 246, 0.4)'; }}
                  onMouseOut={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 16px rgba(139, 92, 246, 0.3)'; }}
                >
                  Kapat
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    
  );
};

export default JobPostingsPage;
