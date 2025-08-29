import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Eye, FolderOpen, RefreshCw, Copy, Check, GitCompare, Monitor, Smartphone, Tablet, FileText, Play, Pause, AlertCircle, Search, Activity, Settings, Folder, Save, Download, Upload, X, Plus, Trash2 } from 'lucide-react';
import * as BabelStandalone from '@babel/standalone'

// Type definitions
interface FileInfo {
  name: string;
  content: string;
  size?: number;
  lastModified?: number;
}

interface DetectedChange {
  id: number;
  fileName: string;
  beforeContent: string;
  afterContent: string;
  timestamp: string;
  detected: string;
}

interface UIDiffStats {
  filesWatched: number;
  changesDetected: number;
}

interface UIDiffConfig {
  autoDetectFiles?: boolean;
  watchInterval?: number;
  fileExtensions?: string[];
  excludePatterns?: string[];
  onChangeDetected?: (change: DetectedChange) => void;
  onError?: (error: string) => void;
  componentProps?: Record<string, any>;
}

interface UIDiffHookReturn {
  discoveredFiles: FileInfo[];
  isWatching: boolean;
  fileContents: Record<string, string>;
  detectedChanges: DetectedChange[];
  currentDiff: DetectedChange | null;
  stats: UIDiffStats;
  startWatching: () => void;
  stopWatching: () => void;
  addFiles: (files: FileInfo[]) => void;
  removeFile: (fileName: string) => void;
  setCurrentDiff: (diff: DetectedChange | null) => void;
  detectChange: (fileName: string, newContent: string) => void;
}

interface ComponentRendererProps {
  code: string;
  componentProps?: Record<string, any>;
  onError?: (error: Error) => void;
}

interface UIDiffToolProps {
  config?: UIDiffConfig;
  className?: string;
  style?: React.CSSProperties;
  onChangeDetected?: (change: DetectedChange) => void;
  onError?: (error: string) => void;
  componentProps?: Record<string, any>;
}

type ViewMode = 'split' | 'before' | 'after';
type DeviceSize = 'desktop' | 'tablet' | 'mobile';

// Main reusable hook for UI diffing functionality
const useUIDiff = (config: UIDiffConfig = {}): UIDiffHookReturn => {
  const {
    autoDetectFiles = true,
    watchInterval = 2000,
    fileExtensions = ['.jsx', '.js', '.tsx', '.ts'],
    excludePatterns = ['node_modules', '.git', 'dist', 'build', '__tests__'],
    onChangeDetected = () => {},
    onError = () => {},
    componentProps = {}
  } = config;

  const [discoveredFiles, setDiscoveredFiles] = useState<FileInfo[]>([]);
  const [isWatching, setIsWatching] = useState<boolean>(false);
  const [fileContents, setFileContents] = useState<Record<string, string>>({});
  const [lastSnapshots, setLastSnapshots] = useState<Record<string, string>>({});
  const [detectedChanges, setDetectedChanges] = useState<DetectedChange[]>([]);
  const [currentDiff, setCurrentDiff] = useState<DetectedChange | null>(null);
  const [stats, setStats] = useState<UIDiffStats>({ filesWatched: 0, changesDetected: 0 });
  
  const watchIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const detectChange = useCallback((fileName: string, newContent: string): void => {
    const oldContent = lastSnapshots[fileName];
    
    if (oldContent && oldContent !== newContent) {
      const change: DetectedChange = {
        id: Date.now(),
        fileName,
        beforeContent: oldContent,
        afterContent: newContent,
        timestamp: new Date().toISOString(),
        detected: new Date().toLocaleTimeString()
      };

      setDetectedChanges(prev => [change, ...prev.slice(0, 19)]);
      setCurrentDiff(change);
      setLastSnapshots(prev => ({ ...prev, [fileName]: newContent }));
      setFileContents(prev => ({ ...prev, [fileName]: newContent }));
      setStats(prev => ({ 
        ...prev, 
        changesDetected: prev.changesDetected + 1 
      }));
      
      onChangeDetected(change);
    }
  }, [lastSnapshots, onChangeDetected]);

  const startWatching = useCallback((): void => {
    if (discoveredFiles.length === 0) {
      onError('No files to watch');
      return;
    }

    setIsWatching(true);
    watchIntervalRef.current = setInterval(() => {
      // In real implementation, this would read actual files
      // For demo, simulate changes
      if (Math.random() < 0.1) {
        const randomFile = discoveredFiles[Math.floor(Math.random() * discoveredFiles.length)];
        const mockNewContent = generateMockContent(randomFile.name);
        detectChange(randomFile.name, mockNewContent);
      }
    }, watchInterval);
  }, [discoveredFiles, watchInterval, detectChange, onError]);

  const stopWatching = useCallback((): void => {
    setIsWatching(false);
    if (watchIntervalRef.current) {
      clearInterval(watchIntervalRef.current);
      watchIntervalRef.current = null;
    }
  }, []);

  const addFiles = (files: FileInfo[]): void => {
    const validFiles = files.filter(file => 
      fileExtensions.some(ext => file.name?.endsWith(ext)) &&
      !excludePatterns.some(pattern => file.name?.includes(pattern))
    );

    setDiscoveredFiles(prev => [...prev, ...validFiles]);
    setStats(prev => ({ 
      ...prev, 
      filesWatched: prev.filesWatched + validFiles.length 
    }));

    // Initialize content for new files
    validFiles.forEach(file => {
      if (file.content) {
        setFileContents(prev => ({ ...prev, [file.name]: file.content }));
        setLastSnapshots(prev => ({ ...prev, [file.name]: file.content }));
      }
    });
  };

  const removeFile = (fileName: string): void => {
    setDiscoveredFiles(prev => prev.filter(f => f.name !== fileName));
    setFileContents(prev => {
      const { [fileName]: removed, ...rest } = prev;
      return rest;
    });
    setLastSnapshots(prev => {
      const { [fileName]: removed, ...rest } = prev;
      return rest;
    });
    setDetectedChanges(prev => prev.filter(c => c.fileName !== fileName));
    if (currentDiff?.fileName === fileName) {
      setCurrentDiff(null);
    }
    setStats(prev => ({ 
      ...prev, 
      filesWatched: Math.max(0, prev.filesWatched - 1)
    }));
  };

  useEffect(() => {
    return () => {
      if (watchIntervalRef.current) {
        clearInterval(watchIntervalRef.current);
      }
    };
  }, []);

  return {
    discoveredFiles,
    isWatching,
    fileContents,
    detectedChanges,
    currentDiff,
    stats,
    startWatching,
    stopWatching,
    addFiles,
    removeFile,
    setCurrentDiff,
    detectChange
  };
};

// Helper function to generate mock content
const generateMockContent = (fileName: string): string => {
  return `function UpdatedComponent({ name, role }: { name?: string; role?: string }) {
  return (
    <div className="updated-component">
      <div className="avatar-section">
        <div className="avatar">{name?.charAt(0) || 'U'}</div>
      </div>
      <h2 className="welcome-title">
        Welcome back, {name}!
      </h2>
      <p className="role-badge">{role}</p>
      <div className="action-buttons">
        <button className="primary-btn">Continue</button>
        <button className="secondary-btn">Profile</button>
      </div>
      <style jsx>{\`
        .updated-component {
          padding: 24px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border-radius: 16px;
          color: white;
          text-align: center;
          box-shadow: 0 8px 32px rgba(0,0,0,0.1);
        }
        .avatar { 
          width: 60px; height: 60px; background: rgba(255,255,255,0.2);
          border-radius: 50%; display: flex; align-items: center; 
          justify-content: center; margin: 0 auto 16px; font-size: 24px; font-weight: bold;
        }
        .welcome-title { margin: 16px 0 8px 0; font-size: 24px; font-weight: 600; }
        .role-badge { 
          background: rgba(255,255,255,0.2); padding: 6px 12px; 
          border-radius: 20px; display: inline-block; margin: 8px 0 20px 0; 
        }
        .action-buttons { display: flex; gap: 12px; justify-content: center; }
        .primary-btn, .secondary-btn { 
          padding: 12px 20px; border-radius: 8px; font-weight: 600; cursor: pointer; 
        }
        .primary-btn { 
          background: rgba(255,255,255,0.9); color: #667eea; border: none; 
        }
        .secondary-btn { 
          background: transparent; color: white; border: 2px solid rgba(255,255,255,0.3); 
        }
      \`}</style>
    </div>
  );
}`;
};

// Reusable component renderer

// type ComponentRendererProps = {
//   code: string
//   componentProps?: Record<string, any>
//   onError?: (error: Error) => void
// }

const getBabel = () => {
  return (BabelStandalone as any)?.transform
    ? BabelStandalone
    : (window as any)?.Babel
}

const babelOptions = {
  presets: [
    ['env', { modules: 'commonjs' }],
    'react',
    'typescript',
  ],
}

const ComponentRenderer: React.FC<ComponentRendererProps> = ({
  code,
  componentProps = {},
  onError = () => {},
}) => {
  try {
    const Babel = getBabel()
    if (!Babel) throw new Error('Babel not found')

    const { code: transpiled } = Babel.transform(code, babelOptions)

    const module = { exports: {} as any }
    const exports = module.exports

    const factory = new Function('React', 'module', 'exports', transpiled)
    factory(React, module, exports)

    let Component =
      module.exports?.default ?? module.exports ?? exports?.default ?? exports

    if (typeof Component !== 'function' && typeof Component !== 'object') {
      throw new Error('No valid React component found')
    }

    return React.createElement(Component as React.ComponentType<any>, componentProps)
  } catch (err) {
    const error = err as Error
    onError(error)
    return (
      <div className="text-red-600 p-4 bg-red-50 rounded-lg border border-red-200">
        <div className="flex items-center gap-2">
          <AlertCircle className="w-5 h-5" />
          <span className="font-medium">Render Error</span>
        </div>
        <div className="text-sm mt-2 whitespace-pre-wrap">{error.message}</div>
      </div>
    )
  }
}

// Main reusable UI Diff Tool component
const ReusableUIDiffTool: React.FC<UIDiffToolProps> = ({ 
  config = {},
  className = "",
  style = {},
  onChangeDetected = () => {},
  onError = () => {},
  componentProps = { name: "User", role: "Developer" }
}) => {
  const diffHook = useUIDiff({
    ...config,
    onChangeDetected,
    onError,
    componentProps
  });

  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [deviceSize, setDeviceSize] = useState<DeviceSize>('desktop');
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize with sample data for demo
//   useEffect(() => {
//     const sampleFiles: FileInfo[] = [
//       {
//         name: 'WelcomeCard.tsx',
//         content: `interface WelcomeCardProps {
//   name?: string;
//   role?: string;
// }

// function WelcomeCard({ name, role }: WelcomeCardProps) {
//   return (
//     <div style={{
//       padding: '20px',
//       border: '1px solid #ccc',
//       borderRadius: '8px',
//       backgroundColor: '#f9f9f9'
//     }}>
//       <h2 style={{ color: '#333', marginBottom: '10px' }}>
//         Welcome, {name}!
//       </h2>
//       <p style={{ color: '#666' }}>
//         Role: {role}
//       </p>
//       <button style={{
//         padding: '8px 16px',
//         backgroundColor: '#007bff',
//         color: 'white',
//         border: 'none',
//         borderRadius: '4px',
//         marginTop: '10px'
//       }}>
//         Get Started
//       </button>
//     </div>
//   );
// }`
//       },
//       {
//         name: 'UserProfile.tsx',
//         content: `interface UserProfileProps {
//   name?: string;
//   role?: string;
// }

// function UserProfile({ name, role }: UserProfileProps) {
//   return (
//     <div className="user-profile">
//       <img src="/api/avatar" alt="Avatar" />
//       <h3>{name}</h3>
//       <p>{role}</p>
//     </div>
//   );
// }`
//       }
//     ];
    
//     diffHook.addFiles(sampleFiles);
//   }, []);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const files = Array.from(event.target.files || []);
    const processedFiles: FileInfo[] = [];
    
    for (const file of files) {
      if (config.fileExtensions?.some(ext => file.name.endsWith(ext)) || 
          ['.jsx', '.js', '.tsx', '.ts'].some(ext => file.name.endsWith(ext))) {
        try {
          const content = await file.text();
          processedFiles.push({
            name: file.name,
            content,
            size: file.size,
            lastModified: file.lastModified
          });
        } catch (err) {
          const error = err as Error;
          setError(`Failed to read ${file.name}: ${error.message}`);
        }
      }
    }
    
    if (processedFiles.length > 0) {
      diffHook.addFiles(processedFiles);
      setError('');
    }
  };

  const exportConfiguration = (): void => {
    const exportData = {
      config,
      files: diffHook.discoveredFiles,
      changes: diffHook.detectedChanges,
      stats: diffHook.stats,
      exportedAt: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ui-diff-config-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getDeviceStyles = (): React.CSSProperties => {
    switch (deviceSize) {
      case 'mobile': 
        return { maxWidth: '375px', margin: '0 auto' };
      case 'tablet': 
        return { maxWidth: '768px', margin: '0 auto' };
      default: 
        return { maxWidth: '100%' };
    }
  };

  // Auto-simulate changes for demo
  // useEffect(() => {
  //   if (diffHook.discoveredFiles.length > 0 && Math.random() < 0.3) {
  //     const timer = setTimeout(() => {
  //       const randomFile = diffHook.discoveredFiles[Math.floor(Math.random() * diffHook.discoveredFiles.length)];
  //       const mockContent = generateMockContent(randomFile.name);
  //       diffHook.detectChange(randomFile.name, mockContent);
  //     }, 5000);
      
  //     return () => clearTimeout(timer);
  //   }
  // }, [diffHook.discoveredFiles]);

  return (
    <div className={`min-h-screen bg-gray-50 ${className}`} style={style}>
      {/* Header */}
      <div className="bg-white border-b shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <GitCompare className="w-6 h-6 text-blue-600" />
              <h1 className="text-2xl font-bold text-gray-900">TypeScript UI Diff Tool</h1>
              {diffHook.isWatching && (
                <div className="flex items-center gap-2 px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">
                  <Activity className="w-4 h-4 animate-pulse" />
                  Watching {diffHook.stats.filesWatched} files
                </div>
              )}
            </div>
            
            <div className="flex items-center gap-4 flex-wrap">
              {/* File Upload */}
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium text-sm transition-colors"
              >
                <Upload className="w-4 h-4" />
                Add Files
              </button>
              
              {/* Watch Controls */}
              {!diffHook.isWatching ? (
                <button
                  onClick={diffHook.startWatching}
                  className="flex items-center gap-2 px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium text-sm transition-colors"
                >
                  <Play className="w-4 h-4" />
                  Start Watching
                </button>
              ) : (
                <button
                  onClick={diffHook.stopWatching}
                  className="flex items-center gap-2 px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium text-sm transition-colors"
                >
                  <Pause className="w-4 h-4" />
                  Stop Watching
                </button>
              )}

              {/* Export Config */}
              <button
                onClick={exportConfiguration}
                className="flex items-center gap-2 px-3 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium text-sm transition-colors"
              >
                <Download className="w-4 h-4" />
                Export
              </button>

              {/* View Mode Toggle */}
              <div className="flex bg-gray-100 rounded-lg p-1">
                {(['split', 'before', 'after'] as ViewMode[]).map(mode => (
                  <button
                    key={mode}
                    onClick={() => setViewMode(mode)}
                    className={`px-3 py-2 rounded-md text-sm font-medium transition-colors capitalize ${
                      viewMode === mode ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600 hover:text-gray-800'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>

              {/* Device Toggle */}
              <div className="flex bg-gray-100 rounded-lg p-1">
                {([
                  { size: 'desktop' as DeviceSize, icon: Monitor },
                  { size: 'tablet' as DeviceSize, icon: Tablet },
                  { size: 'mobile' as DeviceSize, icon: Smartphone }
                ]).map(({ size, icon: Icon }) => (
                  <button
                    key={size}
                    onClick={() => setDeviceSize(size)}
                    className={`p-2 rounded-md transition-colors ${
                      deviceSize === size ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600 hover:text-gray-800'
                    }`}
                    title={size}
                  >
                    <Icon className="w-4 h-4" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-4">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 flex items-center gap-2">
            <AlertCircle className="w-5 h-5" />
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Control Panel */}
          <div className="lg:col-span-1 space-y-4">
            {/* Stats */}
            <div className="bg-white rounded-lg shadow-sm border p-4">
              <h3 className="font-semibold text-gray-900 mb-3">Statistics</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Files Watched:</span>
                  <span className="font-medium">{diffHook.stats.filesWatched}</span>
                </div>
                <div className="flex justify-between">
                  <span>Changes Detected:</span>
                  <span className="font-medium text-green-600">{diffHook.stats.changesDetected}</span>
                </div>
              </div>
            </div>

            {/* File List */}
            <div className="bg-white rounded-lg shadow-sm border p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-gray-900">Watched Files</h3>
                <span className="text-xs text-gray-500">{diffHook.discoveredFiles.length} files</span>
              </div>
              
              <div className="space-y-1 max-h-64 overflow-y-auto">
                {diffHook.discoveredFiles.map(file => (
                  <div
                    key={file.name}
                    className={`flex items-center justify-between p-2 rounded-md text-sm transition-colors hover:bg-gray-50 ${
                      diffHook.currentDiff?.fileName === file.name ? 'bg-blue-50 text-blue-700' : 'text-gray-700'
                    }`}
                  >
                    <button
                      onClick={() => {
                        const change = diffHook.detectedChanges.find(c => c.fileName === file.name);
                        if (change) diffHook.setCurrentDiff(change);
                      }}
                      className="flex items-center gap-2 flex-1 text-left"
                    >
                      <FileText className="w-4 h-4" />
                      {file.name}
                    </button>
                    <button
                      onClick={() => diffHook.removeFile(file.name)}
                      className="p-1 text-gray-400 hover:text-red-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Changes */}
            <div className="bg-white rounded-lg shadow-sm border p-4">
              <h3 className="font-semibold text-gray-900 mb-3">Recent Changes</h3>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {diffHook.detectedChanges.slice(0, 5).map(change => (
                  <button
                    key={change.id}
                    onClick={() => diffHook.setCurrentDiff(change)}
                    className={`w-full text-left p-2 rounded-md text-sm transition-colors hover:bg-gray-50 ${
                      diffHook.currentDiff?.id === change.id ? 'bg-blue-50 text-blue-700' : 'text-gray-700'
                    }`}
                  >
                    <div className="font-medium">{change.fileName}</div>
                    <div className="text-xs text-gray-500">{change.detected}</div>
                  </button>
                ))}
                {diffHook.detectedChanges.length === 0 && (
                  <div className="text-sm text-gray-500 text-center py-4">
                    No changes detected yet
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            {diffHook.currentDiff ? (
              <div className="bg-white rounded-lg shadow-sm border">
                <div className="flex items-center justify-between p-4 border-b">
                  <div>
                    <h3 className="font-semibold text-gray-900">{diffHook.currentDiff.fileName}</h3>
                    <p className="text-sm text-gray-500">Changed at {diffHook.currentDiff.detected}</p>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <span className="capitalize">{deviceSize} View</span>
                  </div>
                </div>
                
                <div className="p-6">
                  <div style={getDeviceStyles()}>
                    {viewMode === 'split' && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <h4 className="text-sm font-medium text-red-700 mb-3 text-center">Before</h4>
                          <div className="border-2 border-red-200 rounded-lg p-4 bg-red-50">
                            <ComponentRenderer 
                              code={diffHook.currentDiff.beforeContent} 
                              componentProps={componentProps}
                              onError={(err: Error) => setError(`Before render error: ${err.message}`)}
                            />
                          </div>
                        </div>
                        <div>
                          <h4 className="text-sm font-medium text-green-700 mb-3 text-center">After</h4>
                          <div className="border-2 border-green-200 rounded-lg p-4 bg-green-50">
                            <ComponentRenderer 
                              code={diffHook.currentDiff.afterContent} 
                              componentProps={componentProps}
                              onError={(err: Error) => setError(`After render error: ${err.message}`)}
                            />
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {viewMode === 'before' && (
                      <div>
                        <h4 className="text-sm font-medium text-red-700 mb-3 text-center">Before (Original)</h4>
                        <div className="border-2 border-red-200 rounded-lg p-4 bg-red-50">
                          <ComponentRenderer 
                            code={diffHook.currentDiff.beforeContent} 
                            componentProps={componentProps}
                            onError={(err: Error) => setError(`Before render error: ${err.message}`)}
                          />
                        </div>
                      </div>
                    )}
                    
                    {viewMode === 'after' && (
                      <div>
                        <h4 className="text-sm font-medium text-green-700 mb-3 text-center">After (Updated)</h4>
                        <div className="border-2 border-green-200 rounded-lg p-4 bg-green-50">
                          <ComponentRenderer 
                            code={diffHook.currentDiff.afterContent} 
                            componentProps={componentProps}
                            onError={(err: Error) => setError(`After render error: ${err.message}`)}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow-sm border p-12 text-center">
                <GitCompare className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No changes detected yet</h3>
                <p className="text-gray-500 mb-6">Upload React/TypeScript component files and start watching for changes</p>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium mx-auto"
                >
                  <Upload className="w-4 h-4" />
                  Upload Files
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".jsx,.js,.tsx,.ts"
        onChange={handleFileUpload}
        className="hidden"
      />
    </div>
  );
};

// Export both the hook and component for maximum reusability
export { useUIDiff, ComponentRenderer, ReusableUIDiffTool as default };
export type { 
  FileInfo, 
  DetectedChange, 
  UIDiffStats, 
  UIDiffConfig, 
  UIDiffHookReturn, 
  ComponentRendererProps, 
  UIDiffToolProps,
  ViewMode,
  DeviceSize
};