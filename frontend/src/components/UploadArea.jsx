import { useCallback, useState } from 'react';
import { UploadCloud } from 'lucide-react';

const UploadArea = ({ onUpload, isUploading }) => {
  const [isDragActive, setIsDragActive] = useState(false);

  const handleDrag = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onUpload(e.dataTransfer.files[0]);
    }
  }, [onUpload]);

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      onUpload(e.target.files[0]);
    }
  };

  return (
    <div
      className={`upload-area ${isDragActive ? 'active' : ''}`}
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
      onClick={() => document.getElementById('file-upload').click()}
    >
      <input 
        id="file-upload" 
        type="file" 
        accept=".csv,.txt,.pdf" 
        onChange={handleChange} 
        disabled={isUploading}
      />
      <UploadCloud className="upload-icon" />
      <p style={{ fontSize: '1.2rem', fontWeight: 500, margin: '0 0 0.5rem 0' }}>
        {isUploading ? 'Uploading...' : 'Drag & Drop your bill here'}
      </p>
      <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '0.9rem' }}>
        or click to browse files
      </p>
    </div>
  );
};

export default UploadArea;
