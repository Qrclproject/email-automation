import { useState, useEffect } from 'react';
import { Play, Pause, Loader2, AlertCircle } from 'lucide-react';
import { Button } from '../components/common/Button';
import StatCard from '../components/dashboard/StatCard';
import { api } from '../services/api';

export default function CommandCenter() {
  const [settings, setSettings] = useState({ 
    batchSize: 25, 
    intervalSeconds: 30, 
    isGloballyPaused: false 
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Note: These stats are currently hardcoded. To make them real, 
  // you would need to create an endpoint that aggregates data from MongoDB.
  const [stats] = useState({ 
    queuedNow: 1420, 
    sentToday: 550, 
    activeUsers: 7 
  });

  // Fetch settings on load
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await api.get('/campaigns/system/settings');
        setSettings(res.data);
      } catch (err: any) {
        console.error('Failed to fetch settings:', err);
        setError('Could not load system settings. Check backend logs.');
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  // Handle Slider Changes (Saves when user releases the mouse)
  const handleSettingChange = async (key: 'batchSize' | 'intervalSeconds', value: number) => {
    setSaving(true);
    setError(null);
    try {
      await api.put('/campaigns/system/settings', { [key]: value });
    } catch (err: any) {
      console.error('Failed to save setting', err);
      setError('Failed to save settings to server.');
    } finally {
      setSaving(false);
    }
  };

  // Handle Pause / Resume
  const handleToggleQueue = async (pause: boolean) => {
    setSaving(true);
    setError(null);
    try {
      await api.post('/campaigns/system/toggle-queue', { pause });
      setSettings(prev => ({ ...prev, isGloballyPaused: pause }));
    } catch (err: any) {
      console.error('Failed to toggle queue', err);
      setError('Failed to pause/resume the queue.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500">
        <Loader2 className="w-8 h-8 animate-spin mr-3" /> Loading Command Center...
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Command Center</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm">Queue, limits and system health</p>
        </div>
        <div className="flex gap-3">
          <Button 
            variant="outline" 
            onClick={() => handleToggleQueue(true)}
            disabled={settings.isGloballyPaused || saving}
            className={`flex items-center gap-2 ${settings.isGloballyPaused ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <Pause className="w-4 h-4" /> Pause all
          </Button>
          <Button 
            onClick={() => handleToggleQueue(false)}
            disabled={!settings.isGloballyPaused || saving}
            className={`flex items-center gap-2 bg-[#FFA45C] text-[#2b1500] hover:bg-orange-400 ${!settings.isGloballyPaused ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />} 
            Resume
          </Button>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 text-red-700 border border-red-200 rounded-lg flex items-center gap-2">
          <AlertCircle className="w-5 h-5" /> {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <StatCard label="Queued now" value={stats.queuedNow.toLocaleString()} />
        <StatCard label="Sent today" value={stats.sentToday.toLocaleString()} />
        <StatCard label="Active users" value={stats.activeUsers.toString()} />
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm transition-colors">
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">Queue status</p>
          <h3 className={`text-2xl font-bold ${
            settings.isGloballyPaused ? 'text-yellow-600 dark:text-yellow-500' : 'text-green-600 dark:text-green-500'
          }`}>
            {settings.isGloballyPaused ? 'Paused' : 'Healthy'}
          </h3>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm transition-colors">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">Sending Controls</h2>
            {saving && <span className="text-xs text-gray-400 flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin"/> Saving...</span>}
          </div>
          
          <div className="space-y-6">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="font-medium text-gray-700 dark:text-gray-300">Batch size</span>
                <span className="text-gray-500 dark:text-gray-400">{settings.batchSize} emails</span>
              </div>
              <input 
                type="range" 
                min="1" 
                max="100" 
                value={settings.batchSize} 
                onChange={(e) => setSettings({ ...settings, batchSize: parseInt(e.target.value) })}
                onMouseUp={() => handleSettingChange('batchSize', settings.batchSize)}
                onTouchEnd={() => handleSettingChange('batchSize', settings.batchSize)}
                className="w-full accent-[#FFA45C]" 
              />
            </div>
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="font-medium text-gray-700 dark:text-gray-300">Interval between batches</span>
                <span className="text-gray-500 dark:text-gray-400">{settings.intervalSeconds} seconds</span>
              </div>
              <input 
                type="range" 
                min="5" 
                max="300" 
                step="5"
                value={settings.intervalSeconds} 
                onChange={(e) => setSettings({ ...settings, intervalSeconds: parseInt(e.target.value) })}
                onMouseUp={() => handleSettingChange('intervalSeconds', settings.intervalSeconds)}
                onTouchEnd={() => handleSettingChange('intervalSeconds', settings.intervalSeconds)}
                className="w-full accent-[#FFA45C]" 
              />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm transition-colors">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-6">Audit Log</h2>
          <div className="space-y-4">
            {/* Note: This is still a placeholder. To make it real, you need a database collection to store logs. */}
            {[
              { user: 'System', action: settings.isGloballyPaused ? 'Queue paused by Admin' : 'Queue running normally', time: 'Just now' },
              { user: 'Admin', action: `Batch size changed to ${settings.batchSize}`, time: 'Just now' },
              { user: 'Admin', action: `Interval changed to ${settings.intervalSeconds}s`, time: 'Just now' },
            ].map((log, i) => (
              <div key={i} className="flex justify-between items-center text-sm py-2 border-b border-gray-100 dark:border-gray-700 last:border-0">
                <span className="font-medium text-gray-900 dark:text-white w-24">{log.user}</span>
                <span className="text-gray-600 dark:text-gray-300 flex-1">{log.action}</span>
                <span className="text-gray-400 dark:text-gray-500 text-xs">{log.time}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}