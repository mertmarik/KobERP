import { useState, useEffect } from 'react';
import { 
  FolderIcon,
  FileTextIcon,
  PlusIcon,
  UploadIcon,
  DownloadIcon,
  TrashIcon,
  EditIcon,
  SearchIcon,
  XIcon,
  FolderPlusIcon,
  ArrowLeftIcon,
  FileIcon,
  MoreVerticalIcon,
  BarChart3Icon,
  AlertCircleIcon,
  CheckCircleIcon,
  LoaderIcon
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';

const DocumentsPage = () => {
  const { accessToken } = useAuth();
  const API_BASE_URL = import.meta.env.VITE_API_DOCUMENT_URL || 'http://localhost:8081';
  const AI_API_BASE_URL = import.meta.env.VITE_API_AI_URL || 'http://localhost:8004';

  // State
  const [documents, setDocuments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [currentCategory, setCurrentCategory] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState(''); // 'upload', 'edit', 'analyze'
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [formData, setFormData] = useState({ 
    fileName: '', 
    description: '', 
    category: '',
    file: null 
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [presignedUrls, setPresignedUrls] = useState({}); // {documentId: presignedUrl}
  const [analysisResult, setAnalysisResult] = useState(null);

  // Fetch documents on component mount
  useEffect(() => {
    fetchDocuments();
  }, [accessToken]);

  // Extract unique categories
  useEffect(() => {
    const uniqueCategories = [...new Set(documents.map(doc => doc.category).filter(Boolean))];
    setCategories(uniqueCategories);
  }, [documents]);

  // API Functions
  const fetchDocuments = async () => {
    if (!accessToken) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`${API_BASE_URL}/documents`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error('Dokümanlar yüklenirken bir hata oluştu');
      }

      const result = await response.json();
      if (result.success) {
        setDocuments(result.data || []);
      } else {
        throw new Error(result.error || 'Dokümanlar alınamadı');
      }
    } catch (err) {
      console.error('Fetch documents error:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const uploadDocument = async (e) => {
    e.preventDefault();
    if (!formData.file || !accessToken) return;

    setIsLoading(true);
    setError(null);
    
    try {
      const formDataToSend = new FormData();
      formDataToSend.append('file', formData.file);
      
      const queryParams = new URLSearchParams();
      if (formData.description) queryParams.append('description', formData.description);
      if (formData.category) queryParams.append('category', formData.category);

      const response = await fetch(`${API_BASE_URL}/documents/upload?${queryParams}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`
        },
        body: formDataToSend
      });

      if (!response.ok) {
        throw new Error('Dosya yüklenirken bir hata oluştu');
      }

      const result = await response.json();
      if (result.success) {
        setSuccessMessage('Dosya başarıyla yüklendi!');
        fetchDocuments(); // Refresh list
        setIsModalOpen(false);
        setFormData({ fileName: '', description: '', category: '', file: null });
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        throw new Error(result.error || 'Dosya yüklenemedi');
      }
    } catch (err) {
      console.error('Upload error:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const updateDocument = async (e) => {
    e.preventDefault();
    if (!selectedDocument || !accessToken) return;

    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`${API_BASE_URL}/documents/${selectedDocument.id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          fileName: formData.fileName,
          description: formData.description,
          category: formData.category
        })
      });

      if (!response.ok) {
        throw new Error('Dosya güncellenirken bir hata oluştu');
      }

      const result = await response.json();
      if (result.success) {
        setSuccessMessage('Dosya başarıyla güncellendi!');
        fetchDocuments();
        setIsModalOpen(false);
        setSelectedDocument(null);
        setFormData({ fileName: '', description: '', category: '', file: null });
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        throw new Error(result.error || 'Dosya güncellenemedi');
      }
    } catch (err) {
      console.error('Update error:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const deleteDocument = async (docId) => {
    if (!window.confirm('Bu dosyayı silmek istediğinize emin misiniz?')) return;
    if (!accessToken) return;

    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`${API_BASE_URL}/documents/${docId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error('Dosya silinirken bir hata oluştu');
      }

      const result = await response.json();
      if (result.success) {
        setSuccessMessage('Dosya başarıyla silindi!');
        fetchDocuments();
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        throw new Error(result.error || 'Dosya silinemedi');
      }
    } catch (err) {
      console.error('Delete error:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const downloadDocument = async (doc) => {
    if (!accessToken) return;

    try {
      const response = await fetch(`${API_BASE_URL}/documents/${doc.id}/download`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error('Dosya indirilirken bir hata oluştu');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.fileName || doc.originalFileName || 'document';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error('Download error:', err);
      setError('Dosya indirilemedi');
      setTimeout(() => setError(null), 3000);
    }
  };

  const analyzeDocument = async (doc) => {
    if (!accessToken) return;

    setIsLoading(true);
    setError(null);
    setAnalysisResult(null);
    
    try {
      // Step 1: Get presigned URL from document service
      console.log('Step 1: Getting presigned URL for document:', doc.id);
      const urlResponse = await fetch(`${API_BASE_URL}/documents/${doc.id}/url`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!urlResponse.ok) {
        throw new Error('Presigned URL alınamadı');
      }

      const urlResult = await urlResponse.json();
      if (!urlResult.success || !urlResult.data) {
        throw new Error(urlResult.error || 'URL alınamadı');
      }

      const presignedUrl = urlResult.data;
      console.log('Presigned URL received:', presignedUrl);
      
      // Save presigned URL to state
      setPresignedUrls(prev => ({
        ...prev,
        [doc.id]: presignedUrl
      }));

      // Step 2: Send presigned URL to AI service for analysis
      console.log('Step 2: Sending presigned URL to AI service for analysis');
      
      // FormData ile gönder (AI servisi Form parametrelerini bekliyor)
      const formData = new FormData();
      formData.append('image_url', presignedUrl);  // MinIO'dan gelen URL'i olduğu gibi gönder
      formData.append('filename', doc.fileName || doc.originalFileName || 'document');
      
      const analysisResponse = await fetch(`${AI_API_BASE_URL}/api/v1/analyze`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`
          // Content-Type: multipart/form-data otomatik set edilir
        },
        body: formData
      });

      if (!analysisResponse.ok) {
        const errorData = await analysisResponse.json().catch(() => null);
        throw new Error(errorData?.detail || 'Analiz başarısız oldu');
      }

      const analysisData = await analysisResponse.json();
      console.log('Analysis result:', analysisData);
      
      setAnalysisResult(analysisData);
      setSelectedDocument(doc);
      setModalType('analyze');
      setIsModalOpen(true);
      
    } catch (err) {
      console.error('Analyze document error:', err);
      setError(err.message);
      setTimeout(() => setError(null), 5000);
    } finally {
      setIsLoading(false);
    }
  };

  const searchDocuments = async (query) => {
    if (!query || !accessToken) {
      fetchDocuments();
      return;
    }

    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`${API_BASE_URL}/documents/search?q=${encodeURIComponent(query)}`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error('Arama sırasında bir hata oluştu');
      }

      const result = await response.json();
      if (result.success) {
        setDocuments(result.data || []);
      } else {
        throw new Error(result.error || 'Arama başarısız');
      }
    } catch (err) {
      console.error('Search error:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchDocumentsByCategory = async (category) => {
    if (!accessToken) return;

    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`${API_BASE_URL}/documents/category/${encodeURIComponent(category)}`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error('Kategori dokümanları yüklenirken bir hata oluştu');
      }

      const result = await response.json();
      if (result.success) {
        setDocuments(result.data || []);
      } else {
        throw new Error(result.error || 'Dokümanlar alınamadı');
      }
    } catch (err) {
      console.error('Fetch by category error:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Helper Functions
  const handleCategoryChange = (category) => {
    setCurrentCategory(category);
    if (category) {
      fetchDocumentsByCategory(category);
    } else {
      fetchDocuments();
    }
  };

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchTerm(value);
    
    // Debounce search
    if (value.length >= 3) {
      const timeoutId = setTimeout(() => {
        searchDocuments(value);
      }, 500);
      return () => clearTimeout(timeoutId);
    } else if (value.length === 0) {
      fetchDocuments();
    }
  };

  const openModal = (type, item = null) => {
    setModalType(type);
    setSelectedDocument(item);
    if (type === 'edit' && item) {
      setFormData({ 
        fileName: item.fileName || item.originalFileName,
        description: item.description || '',
        category: item.category || '',
        file: null
      });
    } else {
      const defaultCategory = currentCategory === 'uncategorized' ? '' : (currentCategory || '');
      setFormData({ fileName: '', description: '', category: defaultCategory, file: null });
    }
    setIsModalOpen(false);
    setError(null);
    setTimeout(() => setIsModalOpen(true), 100);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData(prev => ({
        ...prev,
        file: file,
        fileName: file.name
      }));
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Intl.DateTimeFormat('tr-TR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(dateString));
  };

  const getFileIcon = (type) => {
    const iconProps = { size: 20 };
    if (!type) return <FileIcon {...iconProps} />;
    
    const lowerType = type.toLowerCase();
    if (lowerType.includes('pdf') || lowerType.includes('doc') || lowerType.includes('txt')) {
      return <FileTextIcon {...iconProps} />;
    }
    return <FileIcon {...iconProps} />;
  };

  const filteredDocuments = () => {
    let docs = documents;
    
    if (currentCategory === 'uncategorized') {
      docs = docs.filter(doc => !doc.category);
    } else if (currentCategory) {
      docs = docs.filter(doc => doc.category === currentCategory);
    }
    
    if (searchTerm && searchTerm.length < 3) {
      docs = docs.filter(doc => 
        doc.fileName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        doc.originalFileName?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    return docs;
  };

  const getCategoryCount = (category) => {
    return documents.filter(doc => doc.category === category).length;
  };

  const uncategorizedCount = documents.filter(doc => !doc.category).length;

  return (
    <div className="dashboard-root">
      <Sidebar />
      
      <div className="documents-container">
        <header className="documents-header">
          <div className="documents-header__inner">
            <div className="documents-header__left">
              {currentCategory && (
                <button
                  onClick={() => handleCategoryChange(null)}
                  className="back-button"
                  title="Geri"
                >
                  <ArrowLeftIcon size={24} />
                </button>
              )}
              <div className="documents-header__icon">
                {currentCategory ? <FolderIcon size={28} /> : <FileTextIcon size={28} />}
              </div>
              <div>
                <h1 className="documents-title">
                  {currentCategory === 'uncategorized' ? 'Kategorisiz Dosyalar' : (currentCategory || 'Dokümanlarım')}
                </h1>
                <p className="documents-subtitle">
                  {currentCategory 
                    ? `${filteredDocuments().length} dosya`
                    : `${documents.length} toplam dosya • ${categories.length} kategori`
                  }
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Messages */}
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

        <main className="documents-main">
          <div className="documents-toolbar">
            <div className="documents-search">
              <SearchIcon size={20} className="documents-search__icon" />
              <input
                type="text"
                placeholder="Dosya ara (en az 3 karakter)..."
                value={searchTerm}
                onChange={handleSearchChange}
                className="documents-search__input"
              />
            </div>
            <div className="documents-actions">
              <button onClick={() => openModal('upload')} className="btn-document-action">
                <UploadIcon size={20} />
                <span>Dosya Yükle</span>
              </button>
            </div>
          </div>

          {/* Loading State */}
          {isLoading && (
            <div className="loading-state">
              <LoaderIcon size={48} className="spinner" />
              <p>Yükleniyor...</p>
            </div>
          )}

          {/* Category View */}
          {!currentCategory && !isLoading && (
            <div className="folders-grid">
              {/* Uncategorized */}
              {uncategorizedCount > 0 && (
                <div 
                  className="folder-card folder-card--uncategorized"
                  onClick={() => handleCategoryChange('uncategorized')}
                >
                  <div className="folder-card__icon">
                    <FolderIcon size={32} />
                  </div>
                  <div className="folder-card__info">
                    <h3 className="folder-card__name">Kategorisiz</h3>
                    <p className="folder-card__meta">{uncategorizedCount} dosya</p>
                  </div>
                </div>
              )}

              {/* Categories */}
              {categories.map((category) => (
                <div 
                  key={category}
                  className="folder-card"
                  onClick={() => handleCategoryChange(category)}
                >
                  <div className="folder-card__icon">
                    <FolderIcon size={32} />
                  </div>
                  <div className="folder-card__info">
                    <h3 className="folder-card__name">{category}</h3>
                    <p className="folder-card__meta">{getCategoryCount(category)} dosya</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Documents View */}
          {(currentCategory !== null || documents.length > 0) && !isLoading && (
            <div className="documents-grid">
              {filteredDocuments().length === 0 ? (
                <div className="documents-empty">
                  <FileTextIcon size={64} />
                  <p>Henüz dosya yok</p>
                  <button onClick={() => openModal('upload')} className="btn-upload-empty">
                    <UploadIcon size={20} />
                    <span>İlk Dosyayı Yükle</span>
                  </button>
                </div>
              ) : (
                filteredDocuments().map((doc) => (
                  <div key={doc.id} className="document-card">
                    <div className="document-card__icon">
                      {getFileIcon(doc.fileType)}
                    </div>
                    <div className="document-card__info">
                      <h3 className="document-card__name" title={doc.fileName || doc.originalFileName}>
                        {doc.fileName || doc.originalFileName}
                      </h3>
                      <p className="document-card__meta">
                        {formatFileSize(doc.fileSize)} • {formatDate(doc.uploadedAt)}
                      </p>
                      {doc.description && (
                        <p className="document-card__description">{doc.description}</p>
                      )}
                      {doc.category && (
                        <span className="document-card__badge">{doc.category}</span>
                      )}
                    </div>
                    <div className="document-card__actions">
                      <button
                        onClick={() => analyzeDocument(doc)}
                        className="document-action-btn document-action-btn--analyze"
                        title="Analiz Et"
                        disabled={isLoading}
                      >
                        <BarChart3Icon size={16} />
                      </button>
                      <button
                        onClick={() => openModal('edit', doc)}
                        className="document-action-btn document-action-btn--edit"
                        title="Düzenle"
                      >
                        <EditIcon size={16} />
                      </button>
                      <button
                        onClick={() => downloadDocument(doc)}
                        className="document-action-btn document-action-btn--download"
                        title="İndir"
                      >
                        <DownloadIcon size={16} />
                      </button>
                      <button
                        onClick={() => deleteDocument(doc.id)}
                        className="document-action-btn document-action-btn--delete"
                        title="Sil"
                        disabled={isLoading}
                      >
                        <TrashIcon size={16} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </main>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {modalType === 'upload' && 'Dosya Yükle'}
                {modalType === 'edit' && 'Dosyayı Düzenle'}
                {modalType === 'analyze' && 'Belge Analiz Sonucu'}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="modal-close">
                <XIcon size={24} />
              </button>
            </div>

            {modalType === 'analyze' ? (
              <div className="analyze-result">
                {selectedDocument && (
                  <div className="analyze-item analyze-item--full">
                    <span className="analyze-label">Dosya:</span>
                    <span className="analyze-value">{selectedDocument.fileName || selectedDocument.originalFileName}</span>
                  </div>
                )}
                
                {analysisResult ? (
                  <>
                    <div className="analyze-item">
                      <span className="analyze-label">Tarih:</span>
                      <span className="analyze-value">{analysisResult.tarih || 'Bulunamadı'}</span>
                    </div>
                    
                    <div className="analyze-item">
                      <span className="analyze-label">Firma:</span>
                      <span className="analyze-value">{analysisResult.firma || 'Bulunamadı'}</span>
                    </div>
                    
                    <div className="analyze-item">
                      <span className="analyze-label">Ücret:</span>
                      <span className="analyze-value">{analysisResult.ucret || 'Bulunamadı'}</span>
                    </div>
                    
                    <div className="analyze-item">
                      <span className="analyze-label">Vergi Miktarı:</span>
                      <span className="analyze-value">{analysisResult.vergi_miktari || 'Bulunamadı'}</span>
                    </div>
                  </>
                ) : (
                  <div className="loading-state">
                    <LoaderIcon size={48} className="spinner" />
                    <p>Belge analiz ediliyor...</p>
                  </div>
                )}
                
                <div className="modal-actions">
                  <button onClick={() => setIsModalOpen(false)} className="btn-submit">
                    Kapat
                  </button>
                </div>
              </div>
            ) : (
              <form 
                onSubmit={modalType === 'upload' ? uploadDocument : updateDocument}
                className="modal-form"
              >
                {modalType === 'upload' && (
                  <div className="form-group">
                    <label className="form-label">Dosya Seç</label>
                    <input
                      type="file"
                      onChange={handleFileChange}
                      className="form-input"
                      required
                    />
                    {formData.file && (
                      <p className="file-info">
                        Seçilen dosya: {formData.file.name} ({formatFileSize(formData.file.size)})
                      </p>
                    )}
                  </div>
                )}

                {modalType === 'edit' && (
                  <div className="form-group">
                    <label className="form-label">Dosya Adı</label>
                    <input
                      type="text"
                      value={formData.fileName}
                      onChange={(e) => setFormData(prev => ({ ...prev, fileName: e.target.value }))}
                      className="form-input"
                      placeholder="Örn: Belge.pdf"
                      required
                    />
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label">Açıklama (Opsiyonel)</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    className="form-input"
                    placeholder="Dosya hakkında kısa açıklama..."
                    rows="3"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Kategori (Opsiyonel)</label>
                  <input
                    type="text"
                    value={formData.category}
                    onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                    className="form-input"
                    placeholder="Örn: Projeler, Sözleşmeler, Raporlar..."
                    list="categories-list"
                  />
                  <datalist id="categories-list">
                    {categories.map(cat => (
                      <option key={cat} value={cat} />
                    ))}
                  </datalist>
                </div>

                <div className="modal-actions">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="btn-cancel">
                    İptal
                  </button>
                  <button type="submit" className="btn-submit" disabled={isLoading}>
                    {isLoading ? 'İşleniyor...' : (modalType === 'upload' ? 'Yükle' : 'Kaydet')}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default DocumentsPage;
