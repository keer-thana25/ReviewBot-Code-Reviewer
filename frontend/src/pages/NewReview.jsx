import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import { Upload, Code2, RotateCcw, Send, Loader2 } from 'lucide-react';
import { createReview, uploadReview } from '../api';
import ProgressSteps from '../components/ProgressSteps';
import { SAMPLE_CODE } from '../sampleCode';

// Step keys must match ProgressSteps keys: validating, analyzing, ai_review, verifying, completed
const STEP_KEYS = ['validating', 'analyzing', 'ai_review', 'verifying', 'completed'];

export default function NewReview() {
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState('validating');
  const [error, setError] = useState('');
  const [uploadedFile, setUploadedFile] = useState(null);
  const fileInputRef = useRef(null);
  const stepTimerRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    return () => clearInterval(stepTimerRef.current);
  }, []);

  function handleFileUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.name.endsWith('.py')) {
      setError('Please upload a .py file.');
      return;
    }
    setUploadedFile(file);
    setTitle(file.name.replace('.py', ''));
    const reader = new FileReader();
    reader.onload = (ev) => {
      setCode(ev.target.result);
      setError('');
    };
    reader.readAsText(file);
  }

  function loadSample() {
    setCode(SAMPLE_CODE);
    setUploadedFile(null);
    setTitle('');
    setError('');
  }

  function clearEditor() {
    setCode('');
    setUploadedFile(null);
    setTitle('');
    setError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function startProgressTicker() {
    let idx = 0;
    setCurrentStep(STEP_KEYS[0]);
    stepTimerRef.current = setInterval(() => {
      idx += 1;
      if (idx < STEP_KEYS.length) {
        setCurrentStep(STEP_KEYS[idx]);
      } else {
        clearInterval(stepTimerRef.current);
      }
    }, 4000);
  }

  async function handleSubmit() {
    if (!code.trim()) {
      setError('Please paste some code or upload a .py file.');
      return;
    }
    setError('');
    setLoading(true);
    startProgressTicker();
    try {
      let review;
      if (uploadedFile) {
        review = await uploadReview(uploadedFile, title || undefined);
      } else {
        review = await createReview(code, title || undefined);
      }
      clearInterval(stepTimerRef.current);
      if (!review?.id) {
        throw new Error('Unexpected response from server: missing review ID.');
      }
      navigate(`/review/${review.id}`);
    } catch (err) {
      clearInterval(stepTimerRef.current);
      setError(err.message || 'Review failed. Please try again.');
      setLoading(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-text">New Review</h1>
        <p className="text-text-muted mt-0.5">Paste Python code or upload a .py file for a verified review.</p>
      </div>

      {!loading ? (
        <>
          {/* Toolbar */}
          <div className="card p-4 flex flex-wrap items-center gap-3">
            <input
              type="text"
              className="input flex-1 min-w-[180px]"
              placeholder="Review title (optional)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <div className="flex items-center gap-2 flex-shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                accept=".py"
                className="hidden"
                onChange={handleFileUpload}
              />
              <button
                className="btn btn-secondary flex items-center gap-2"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="w-4 h-4" />
                Upload .py
              </button>
              <button
                className="btn btn-secondary flex items-center gap-2"
                onClick={loadSample}
              >
                <Code2 className="w-4 h-4" />
                Sample code
              </button>
              <button
                className="btn btn-ghost flex items-center gap-2"
                onClick={clearEditor}
                title="Clear"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {uploadedFile && (
            <div className="text-sm text-accent font-medium flex items-center gap-2 px-1">
              <Upload className="w-4 h-4" />
              {uploadedFile.name} loaded
            </div>
          )}

          {/* Editor */}
          <div className="card overflow-hidden p-0">
            <div className="border-b border-border px-4 py-2.5 flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-400" />
              <div className="w-3 h-3 rounded-full bg-amber-400" />
              <div className="w-3 h-3 rounded-full bg-green-400" />
              <span className="ml-2 text-xs text-text-muted font-mono">python</span>
            </div>
            <Editor
              height="420px"
              language="python"
              theme="vs"
              value={code}
              onChange={(val) => setCode(val || '')}
              options={{
                fontSize: 13,
                fontFamily: "'JetBrains Mono', monospace",
                minimap: { enabled: false },
                wordWrap: 'on',
                lineNumbers: 'on',
                scrollBeyondLastLine: false,
                padding: { top: 12, bottom: 12 },
                renderLineHighlight: 'line',
              }}
            />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-red-700 text-sm">
              {error}
            </div>
          )}

          {/* Submit */}
          <div className="flex justify-end">
            <button
              className="btn btn-primary flex items-center gap-2 px-6"
              onClick={handleSubmit}
              disabled={loading}
            >
              <Send className="w-4 h-4" />
              Review Code
            </button>
          </div>
        </>
      ) : (
        /* Progress view */
        <div className="card p-10 flex flex-col items-center gap-8">
          <div className="text-center">
            <Loader2 className="w-10 h-10 text-accent animate-spin mx-auto mb-3" />
            <h2 className="text-lg font-semibold text-text">Reviewing your code…</h2>
            <p className="text-text-muted text-sm mt-1">This usually takes 10–30 seconds.</p>
          </div>
          <ProgressSteps currentStep={currentStep} />
        </div>
      )}
    </div>
  );
}
