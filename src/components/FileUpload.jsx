import { useState, useRef } from 'react';
import { Check, FileSpreadsheet, Upload, X } from 'lucide-react';

const FileUpload = ({ onFileUpload }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState(null);
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);

    const file = e.dataTransfer.files[0];
    if (file) {
      processFile(file);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      processFile(file);
    }
  };

  const VALID_MIME_TYPES = [
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel',
    'text/csv',
    'application/csv',
  ];
  const MAX_FILE_SIZE = 10 * 1024 * 1024;

  const processFile = (file) => {
    const validExtensions = ['.xlsx', '.xls', '.csv'];
    const fileExtension = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();

    if (!validExtensions.includes(fileExtension)) {
      alert('Please upload a valid Excel or CSV file');
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      alert('File is too large. Maximum size is 10MB.');
      return;
    }

    if (file.type && !VALID_MIME_TYPES.includes(file.type)) {
      alert('Invalid file type. Please upload an Excel or CSV file.');
      return;
    }

    setFileName(file.name);
    onFileUpload(file);
  };

  const handleClearFile = () => {
    setFileName(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onFileUpload(null);
  };

  const openPicker = () => {
    if (!fileName) fileInputRef.current?.click();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openPicker();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Upload a spreadsheet of birthdays: drag and drop or press Enter to browse for an .xlsx, .xls or .csv file"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={openPicker}
      onKeyDown={handleKeyDown}
      className={`dropzone${isDragging ? ' is-dragging' : ''}${
        !isDragging && fileName ? ' is-loaded' : ''
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        onChange={handleFileSelect}
        onClick={(e) => e.stopPropagation()}
        hidden
      />

      {fileName ? (
        <div className="dropzone__loaded">
          <span className="dropzone__icon">
            <FileSpreadsheet aria-hidden="true" />
          </span>

          <p className="dropzone__file">{fileName}</p>
          <span className="dropzone__saved">
            <Check aria-hidden="true" />
            Saved on this device
          </span>

          <button
            type="button"
            aria-label={`Remove ${fileName} and clear all birthdays`}
            onClick={(e) => {
              e.stopPropagation();
              handleClearFile();
            }}
            className="icon-btn dropzone__clear"
          >
            <X aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div>
          <span className="dropzone__icon">
            <Upload aria-hidden="true" />
          </span>

          <p className="dropzone__title">
            {isDragging ? 'Drop it right here' : 'Drop your birthday list here'}
          </p>
          <p className="dropzone__hint">
            Drag and drop, or choose a file. .xlsx, .xls or .csv, up to 10 MB.
          </p>

          <div className="dropzone__formats">
            <span className="format-tag">.xlsx</span>
            <span className="format-tag">.xls</span>
            <span className="format-tag">.csv</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default FileUpload;
