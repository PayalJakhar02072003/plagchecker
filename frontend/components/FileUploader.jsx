"use client";

import { useCallback } from "react";
import { useDropzone } from "react-dropzone";

export default function FileUploader({
  label,
  multiple = false,
  files,
  onFilesSelected,
}) {
  const onDrop = useCallback(
    (accepted) => {
      if (multiple) {
        onFilesSelected([...files, ...accepted]);
      } else {
        onFilesSelected(accepted.slice(0, 1));
      }
    },
    [files, multiple, onFilesSelected]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple,
    accept: {
      "application/pdf": [".pdf"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
    },
  });

  function removeFile(index) {
    onFilesSelected(files.filter((_, i) => i !== index));
  }

  return (
    <div className="space-y-3">
      <label className="label">{label}</label>
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors duration-200 ${
          isDragActive
            ? "border-indigo-500 bg-indigo-50"
            : "border-gray-200 hover:border-indigo-400 hover:bg-slate-50"
        }`}
      >
        <input {...getInputProps()} />
        <div className="text-3xl mb-2">📎</div>
        {isDragActive ? (
          <p className="text-sm text-indigo-600 font-medium">Drop files here...</p>
        ) : (
          <>
            <p className="text-sm text-gray-600 font-medium">
              Drag & drop or <span className="text-indigo-600">browse</span>
            </p>
            <p className="text-xs text-gray-400 mt-1">PDF or DOCX only</p>
          </>
        )}
      </div>

      {files.length > 0 && (
        <ul className="space-y-2">
          {files.map((file, i) => (
            <li
              key={i}
              className="flex items-center justify-between bg-indigo-50 border border-indigo-100 rounded-lg px-4 py-2 text-sm"
            >
              <span className="text-indigo-700 font-medium truncate max-w-xs">📄 {file.name}</span>
              <button
                type="button"
                onClick={() => removeFile(i)}
                className="text-gray-400 hover:text-red-500 ml-3 text-lg leading-none"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
