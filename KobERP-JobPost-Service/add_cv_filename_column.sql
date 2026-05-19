-- CV dosya adı kolonu ekleme
ALTER TABLE erp.job_applications 
ADD COLUMN IF NOT EXISTS cv_file_name VARCHAR(500);

-- Mevcut cv_file_path değerlerini cv_file_name'e kopyala (eğer varsa)
UPDATE erp.job_applications 
SET cv_file_name = cv_file_path 
WHERE cv_file_path IS NOT NULL AND cv_file_name IS NULL;
