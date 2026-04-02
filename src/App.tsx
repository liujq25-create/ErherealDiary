import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Settings, 
  X, 
  Cloud, 
  Sun, 
  CloudRain, 
  CloudSnow, 
  Wind, 
  ChevronRight, 
  Save,
  MapPin,
  Search,
  Loader2,
  Trash2
} from 'lucide-react';
import { format } from 'date-fns';
import { cn, DiaryEntry, generateVibeWithAI, WEATHER_TYPES, getSeason } from './lib/utils';

// --- Components ---

interface DiaryCardProps {
  entry: DiaryEntry;
  onClick: () => void;
}

const DiaryCard: React.FC<DiaryCardProps> = ({ entry, onClick }) => {
  return (
    <motion.div
      layoutId={entry.id}
      onClick={onClick}
      className="group relative flex items-center gap-6 p-4 bg-white/60 backdrop-blur-[2px] border border-sepia/10 rounded-xl cursor-pointer hover:bg-white/90 transition-all duration-300 shadow-sm hover:shadow-md"
    >
      <div className="w-20 h-20 rounded-lg overflow-hidden flex-shrink-0 border border-sepia/10">
        <img 
          src={entry.backgroundUrl} 
          alt="vibe" 
          className="w-full h-full object-cover opacity-90 group-hover:scale-110 transition-transform duration-700"
          referrerPolicy="no-referrer"
        />
      </div>
      
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-3 text-[11px] text-sepia/70 mb-1.5 uppercase tracking-[0.2em] font-sans font-medium">
          <span>{format(new Date(entry.date), 'MMM dd')}</span>
          <span className="flex items-center gap-1">
            <WeatherIcon type={entry.weather} className="w-3 h-3" />
            {entry.weather}
          </span>
        </div>
        <h3 className="text-lg font-serif italic text-ink/80 truncate leading-relaxed">
          {entry.content.split('\n')[0] || 'A quiet moment...'}
        </h3>
      </div>
      
      <div className="flex gap-1.5 opacity-60 group-hover:opacity-100 transition-opacity">
        {entry.keywords.slice(0, 2).map((kw, i) => (
          <span key={i} className="text-[10px] text-sepia/80 uppercase tracking-tighter border border-sepia/20 px-2 py-0.5 rounded-full bg-sepia/5">
            {kw}
          </span>
        ))}
      </div>
    </motion.div>
  );
};

const WeatherIcon = ({ type, className }: { type: string; className?: string }) => {
  switch (type) {
    case WEATHER_TYPES.SUNNY: return <Sun className={className} />;
    case WEATHER_TYPES.RAINY: return <CloudRain className={className} />;
    case WEATHER_TYPES.SNOWY: return <CloudSnow className={className} />;
    case WEATHER_TYPES.MISTY: return <Wind className={className} />;
    default: return <Cloud className={className} />;
  }
};

// --- Main App ---

export default function App() {
  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<DiaryEntry | null>(null);
  const [location, setLocation] = useState('Kyoto, Japan');
  const [showSettings, setShowSettings] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearchingLocation, setIsSearchingLocation] = useState(false);
  const [isGeneratingVibe, setIsGeneratingVibe] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [apiKey, setApiKey] = useState<string>('');
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [tempApiKey, setTempApiKey] = useState('');

  // Load API Key and mock data
  useEffect(() => {
    const savedKey = localStorage.getItem('GEMINI_API_KEY');
    if (savedKey) {
      setApiKey(savedKey);
    } else {
      setShowApiKeyModal(true);
    }
  }, []);

  const handleSaveApiKey = (key: string) => {
    if (!key.trim()) return;
    localStorage.setItem('GEMINI_API_KEY', key.trim());
    setApiKey(key.trim());
    setShowApiKeyModal(false);
    setShowSettings(false);
  };

  const handleNewEntry = async () => {
    if (!apiKey) {
      setShowApiKeyModal(true);
      return;
    }
    setIsGeneratingVibe(true);
    try {
      const now = new Date();
      const weather = WEATHER_TYPES.SUNNY; // In real app, fetch from API
      const vibe = await generateVibeWithAI(weather, location, now, apiKey);
      
      const newEntry: DiaryEntry = {
        id: Date.now().toString(),
        date: now.toISOString(),
        content: '',
        weather,
        location,
        keywords: vibe.keywords,
        backgroundUrl: vibe.backgroundUrl,
        poetry: vibe.poetry,
        quote: vibe.quote,
      };
      setSelectedEntry(newEntry);
      setIsEditing(true);
    } catch (error) {
      console.error('Failed to generate vibe:', error);
      // Fallback
      const now = new Date();
      const newEntry: DiaryEntry = {
        id: Date.now().toString(),
        date: now.toISOString(),
        content: '',
        weather: WEATHER_TYPES.SUNNY,
        location,
        keywords: ['NEW', 'BEGINNING'],
        backgroundUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&q=80&w=1000',
        poetry: '行到水穷处，\n坐看云起时。',
        quote: 'Nature does not hurry, yet everything is accomplished.',
      };
      setSelectedEntry(newEntry);
      setIsEditing(true);
    } finally {
      setIsGeneratingVibe(false);
    }
  };

  const handleSave = (content: string) => {
    if (!selectedEntry) return;
    const updatedEntry = { ...selectedEntry, content };
    const exists = entries.find(e => e.id === updatedEntry.id);
    
    if (exists) {
      setEntries(entries.map(e => e.id === updatedEntry.id ? updatedEntry : e));
    } else {
      setEntries([updatedEntry, ...entries]);
    }
    setIsEditing(false);
    setSelectedEntry(null);
  };

  const handleDelete = (id: string) => {
    setEntries(entries.filter(e => e.id !== id));
    setIsEditing(false);
    setSelectedEntry(null);
    setShowDeleteConfirm(false);
  };

  const searchLocation = async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }
    setIsSearchingLocation(true);
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5`);
      const data = await response.json();
      setSearchResults(data);
    } catch (error) {
      console.error('Geocoding error:', error);
    } finally {
      setIsSearchingLocation(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery) searchLocation(searchQuery);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  return (
    <div className="min-h-screen bg-paper text-ink selection:bg-sepia/10">
      {/* Header */}
      <header className="max-w-4xl mx-auto px-6 py-12 flex justify-between items-end">
        <div>
          <h1 className="text-5xl font-flowery mb-2 text-ink/90">Ethereal Diary</h1>
          <div className="flex items-center gap-2 text-xs text-sepia/80 tracking-widest uppercase font-sans font-medium">
            <MapPin className="w-3 h-3" />
            <span>{location}</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {isGeneratingVibe && (
            <div className="flex items-center gap-2 text-sepia/40 text-[10px] uppercase tracking-[0.2em] animate-pulse">
              <Loader2 className="w-3 h-3 animate-spin" />
              <span>Generating Vibe...</span>
            </div>
          )}
          <button 
            onClick={() => setShowSettings(true)}
            className="p-2 rounded-full hover:bg-sepia/5 transition-colors"
          >
            <Settings className="w-5 h-5 text-sepia/40" />
          </button>
          <button 
            onClick={handleNewEntry}
            className="w-10 h-10 bg-ink text-paper rounded-full flex items-center justify-center hover:scale-110 transition-transform shadow-lg"
          >
            <Plus className="w-6 h-6" />
          </button>
        </div>
      </header>

      {/* Entry List */}
      <main className="max-w-4xl mx-auto px-6 pb-24 space-y-6">
        <div className="p-8 bg-white/60 border border-dashed border-sepia/30 rounded-2xl mb-8 shadow-sm">
          <span className="text-[11px] text-sepia/70 uppercase tracking-[0.2em] mb-2 block font-medium">Today</span>
          <button 
            onClick={handleNewEntry}
            className="text-2xl font-serif italic text-sepia/80 hover:text-sepia transition-colors flex items-center gap-4 group"
          >
            Begin a new chapter...
            <ChevronRight className="w-6 h-6 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all" />
          </button>
        </div>

        {entries.map(entry => (
          <DiaryCard 
            key={entry.id} 
            entry={entry} 
            onClick={() => {
              setSelectedEntry(entry);
              setIsEditing(true);
            }} 
          />
        ))}
      </main>

      {/* Editor Overlay */}
      <AnimatePresence>
        {isEditing && selectedEntry && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-paper flex flex-col overflow-hidden"
          >
            {/* Background Image (Full Screen - Fully Visible) */}
            <div className="absolute inset-0 pointer-events-none">
              <img 
                src={selectedEntry.backgroundUrl} 
                alt="" 
                className="w-full h-full object-cover opacity-100 scale-105"
                referrerPolicy="no-referrer"
              />
            </div>

            {/* Editor Header */}
            <header className="relative z-10 flex justify-between items-center px-12 py-10">
              <div className="flex flex-col">
                <span className="text-base uppercase tracking-[0.4em] text-white/80 font-sans font-medium">
                  {format(new Date(selectedEntry.date), 'EEEE, MMMM do')}
                </span>
                <div className="flex items-center gap-4 mt-2">
                  <span className="text-4xl font-serif italic text-white tracking-tight">
                    {getSeason(new Date(selectedEntry.date)).toLowerCase()}
                  </span>
                  <span className="text-white/40 font-light text-2xl">•</span>
                  <span className="text-lg uppercase tracking-[0.2em] text-white/90 font-sans font-medium">{selectedEntry.location}</span>
                </div>
              </div>
              <div className="flex items-center gap-6">
                {entries.some(e => e.id === selectedEntry.id) && (
                  <div className="flex items-center gap-2">
                    {showDeleteConfirm ? (
                      <div className="flex items-center gap-2 bg-red-500/40 backdrop-blur-md rounded-full px-4 py-1.5 border border-white/20">
                        <span className="text-white text-[10px] uppercase tracking-[0.2em] font-bold">Delete?</span>
                        <button 
                          onClick={() => handleDelete(selectedEntry.id)}
                          className="px-3 py-1 bg-white text-red-600 rounded-full text-[10px] font-bold uppercase tracking-widest hover:bg-red-50 transition-colors"
                        >
                          Yes
                        </button>
                        <button 
                          onClick={() => setShowDeleteConfirm(false)}
                          className="px-3 py-1 bg-white/20 text-white rounded-full text-[10px] font-bold uppercase tracking-widest hover:bg-white/30 transition-colors"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button 
                        onClick={() => setShowDeleteConfirm(true)}
                        className="p-3 bg-red-500/20 rounded-full hover:bg-red-500/40 transition-all group"
                        title="Delete entry"
                      >
                        <Trash2 className="w-5 h-5 text-white group-hover:scale-110 transition-transform" />
                      </button>
                    )}
                  </div>
                )}
                <button 
                  onClick={() => {
                    setIsEditing(false);
                    setShowDeleteConfirm(false);
                  }}
                  className="p-3 bg-white/20 rounded-full hover:bg-white/40 transition-all"
                >
                  <X className="w-5 h-5 text-white" />
                </button>
              </div>
            </header>

            {/* Editor Content */}
            <div className="relative z-10 flex-1 flex px-12 lg:px-24">
              {/* Main Text Area */}
              <div className="flex-1 flex flex-col justify-start pt-12 max-w-4xl">
                <textarea
                  autoFocus
                  defaultValue={selectedEntry.content}
                  onChange={(e) => setSelectedEntry({ ...selectedEntry, content: e.target.value })}
                  placeholder="The ink of your soul..."
                  className="w-full bg-transparent border-none outline-none focus:outline-none focus:ring-0 text-2xl lg:text-3xl font-serif leading-[1.8] placeholder:text-white/20 resize-none min-h-[500px] text-white font-medium drop-shadow-md"
                />
              </div>
            </div>

            {/* Editor Footer */}
            <footer className="relative z-10 px-12 py-10 flex justify-end items-end">
              <button 
                onClick={() => handleSave(selectedEntry.content)}
                className="flex items-center gap-3 px-8 py-4 bg-white text-ink rounded-full hover:bg-white/90 transition-all font-sans text-[11px] uppercase tracking-[0.2em] font-bold shadow-xl shadow-black/20"
              >
                <Save className="w-4 h-4" />
                Seal the memory
              </button>
            </footer>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Settings Modal */}
      <AnimatePresence>
        {showSettings && (
          <div className="fixed inset-0 z-[100] bg-ink/20 backdrop-blur-sm flex items-center justify-center p-6">
            <motion.div 
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="max-w-md w-full bg-paper p-8 rounded-3xl shadow-xl border border-sepia/10"
            >
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-2xl font-serif italic">Settings</h2>
                <button onClick={() => setShowSettings(false)} className="p-2 hover:bg-sepia/5 rounded-full">
                  <X className="w-5 h-5 text-sepia/40" />
                </button>
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-sepia/40 font-sans">Search Location</label>
                  <div className="relative">
                    <input 
                      type="text" 
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full p-4 pl-12 bg-white border border-sepia/10 rounded-xl focus:ring-1 focus:ring-sepia/20 outline-none font-sans text-sm"
                      placeholder="Search city, landmark..."
                    />
                    <div className="absolute left-4 top-1/2 -translate-y-1/2">
                      {isSearchingLocation ? (
                        <Loader2 className="w-4 h-4 text-sepia/40 animate-spin" />
                      ) : (
                        <Search className="w-4 h-4 text-sepia/40" />
                      )}
                    </div>
                  </div>

                  {searchResults.length > 0 && (
                    <div className="mt-2 bg-white border border-sepia/10 rounded-xl overflow-hidden shadow-sm">
                      {searchResults.map((result, idx) => (
                        <button
                          key={idx}
                          onClick={() => {
                            setLocation(result.display_name);
                            setSearchQuery('');
                            setSearchResults([]);
                          }}
                          className="w-full p-3 text-left text-xs font-sans hover:bg-sepia/5 border-b border-sepia/5 last:border-0 transition-colors"
                        >
                          {result.display_name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-sepia/40 font-sans">Current Location</label>
                  <div className="p-4 bg-sepia/5 border border-sepia/10 rounded-xl font-sans text-sm text-sepia/80 italic">
                    {location}
                  </div>
                </div>

                <div className="space-y-2 pt-4 border-t border-sepia/5">
                  <label className="text-[10px] uppercase tracking-widest text-sepia/40 font-sans">Gemini API Key</label>
                  <div className="flex gap-2">
                    <input 
                      type="password" 
                      value={tempApiKey || apiKey}
                      onChange={(e) => setTempApiKey(e.target.value)}
                      className="flex-1 p-4 bg-white border border-sepia/10 rounded-xl focus:ring-1 focus:ring-sepia/20 outline-none font-sans text-sm"
                      placeholder="Enter your API key..."
                    />
                    <button 
                      onClick={() => handleSaveApiKey(tempApiKey || apiKey)}
                      className="px-6 bg-ink text-paper rounded-xl font-sans text-xs uppercase tracking-widest hover:bg-ink/90 transition-colors"
                    >
                      Update
                    </button>
                  </div>
                  <p className="text-[9px] text-sepia/40 leading-relaxed px-1">
                    Your key is stored locally in your browser and never sent to our servers.
                  </p>
                </div>
              </div>

              <button 
                onClick={() => setShowSettings(false)}
                className="w-full mt-10 py-4 bg-ink text-paper rounded-xl font-sans text-xs uppercase tracking-widest"
              >
                Save Changes
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* API Key Modal */}
      <AnimatePresence>
        {showApiKeyModal && (
          <div className="fixed inset-0 z-[200] bg-ink/40 backdrop-blur-md flex items-center justify-center p-6">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="max-w-md w-full bg-paper p-10 rounded-[2.5rem] shadow-2xl border border-sepia/10 text-center"
            >
              <div className="w-16 h-16 bg-sepia/5 rounded-full flex items-center justify-center mx-auto mb-6">
                <Settings className="w-8 h-8 text-sepia/40" />
              </div>
              <h2 className="text-3xl font-serif italic mb-4">Welcome to Ethereal Diary</h2>
              <p className="text-sm text-sepia/60 leading-relaxed mb-8 font-sans">
                To generate AI backgrounds and poetic content, please provide your Gemini API key. 
                You can get one for free at <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-sepia underline hover:text-sepia/80">Google AI Studio</a>.
              </p>
              
              <div className="space-y-4">
                <input 
                  type="password" 
                  value={tempApiKey}
                  onChange={(e) => setTempApiKey(e.target.value)}
                  className="w-full p-5 bg-white border border-sepia/10 rounded-2xl focus:ring-1 focus:ring-sepia/20 outline-none font-sans text-sm text-center"
                  placeholder="Paste your API key here..."
                />
                <button 
                  onClick={() => handleSaveApiKey(tempApiKey)}
                  disabled={!tempApiKey.trim()}
                  className="w-full py-5 bg-ink text-paper rounded-2xl font-sans text-xs uppercase tracking-[0.2em] font-bold shadow-lg hover:scale-[1.02] transition-all disabled:opacity-50 disabled:scale-100"
                >
                  Enter the Sanctuary
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <style>{`
        @keyframes pulse-slow {
          0%, 100% { opacity: 0.15; transform: scale(1.05); }
          50% { opacity: 0.2; transform: scale(1.08); }
        }
        .animate-pulse-slow {
          animation: pulse-slow 10s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}
