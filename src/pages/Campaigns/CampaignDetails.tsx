import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Download, Search, Loader2, AlertCircle, 
  RefreshCw, UserPlus, RotateCcw, Image as ImageIcon, FileArchive, Send, Filter, X, Terminal 
} from 'lucide-react';
import { api } from '../../services/api';
import AddRecipientsModal from '../../components/campaign/AddRecipientsModal';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';

export default function CampaignDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [campaign, setCampaign] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [retryingEmail, setRetryingEmail] = useState<string | null>(null);
  const [sendingEmail, setSendingEmail] = useState<string | null>(null);
  const [isDownloadingZip, setIsDownloadingZip] = useState(false);
  
  // Bulk Selection States
  const [selectedEmails, setSelectedEmails] = useState<string[]>([]);
  const [isBulkProcessing, setIsBulkProcessing] = useState(false);

  // --- DEBUGGING STATE ---
  const [debugLog, setDebugLog] = useState<string | null>(null);

  const fetchCampaign = async () => {
    try {
      const response = await api.get(`/campaigns/${id}`);
      setCampaign(response.data);
    } catch (error) {
      console.error('Failed to fetch campaign', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCampaign();
    
    const interval = setInterval(() => {
      if ((campaign && (campaign.status === 'Sending' || campaign.status === 'Scheduled')) || isAddModalOpen || retryingEmail || sendingEmail || isBulkProcessing) {
        fetchCampaign();
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [id, campaign?.status, isAddModalOpen, retryingEmail, sendingEmail, isBulkProcessing]);

  useEffect(() => {
    setSelectedEmails([]);
  }, [searchTerm, statusFilter]);

  const handleResetCheckIn = async (email: string) => {
    if (!window.confirm(`Are you sure you want to reset the QR code for ${email}? This will allow them to check-in again.`)) return;
    try {
      await api.post(`/campaigns/${id}/reset-checkin`, { email });
      fetchCampaign(); 
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to reset check-in');
    }
  };

  const handleRetry = async (email: string) => {
    setRetryingEmail(email);
    try {
      await api.post(`/campaigns/${id}/retry-recipient`, { email });
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to retry email');
      setRetryingEmail(null);
    }
  };

  // --- UPDATED: Send Now Handler with Debugging ---
  const handleSendNow = async (email: string) => {
    setSendingEmail(email);
    setDebugLog(`[${new Date().toLocaleTimeString()}] Initiating manual send for: ${email}\n\n[Request] POST /campaigns/${id}/send-manual\n[Payload] ${JSON.stringify({ email }, null, 2)}\n\nWaiting for worker to process... (This might take a few seconds)`);

    try {
      // Added a timeout so the frontend doesn't hang forever if the backend worker hangs
      const res = await api.post(`/campaigns/${id}/send-manual`, { email }, { timeout: 60000 });
      
      setDebugLog(prev => `${prev}\n\n✅ [${new Date().toLocaleTimeString()}] Success!\n[Response] ${JSON.stringify(res.data, null, 2)}`);
      
      if (res.data.campaign) {
        setCampaign(res.data.campaign);
      }
    } catch (err: any) {
      console.error("Send Now Error:", err);
      
      const errorMsg = err.response?.data?.message || err.message || 'Unknown error';
      const status = err.response?.status || 'Network Error';
      const fullError = JSON.stringify(err.response?.data || err, null, 2);

      setDebugLog(prev => `${prev}\n\n❌ [${new Date().toLocaleTimeString()}] Failed!\n[Status] ${status}\n[Message] ${errorMsg}\n\n[Full Error Details]\n${fullError}`);
      
      // Refresh to show the failed status in the table
      fetchCampaign();
    } finally {
      setSendingEmail(null);
    }
  };

  // --- BULK ACTIONS ---
  const handleBulkSendNow = async () => {
    if (selectedEmails.length === 0) return;
    setIsBulkProcessing(true);
    setDebugLog(`[${new Date().toLocaleTimeString()}] Initiating BULK manual send for ${selectedEmails.length} emails...`);
    
    try {
      const res = await api.post(`/campaigns/${id}/bulk-send-manual`, { emails: selectedEmails }, { timeout: 60000 });
      setDebugLog(prev => `${prev}\n\n✅ [${new Date().toLocaleTimeString()}] Success!\n[Response] ${JSON.stringify(res.data, null, 2)}`);
      
      setSelectedEmails([]); 
      fetchCampaign(); 
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || err.message || 'Unknown error';
      setDebugLog(prev => `${prev}\n\n❌ [${new Date().toLocaleTimeString()}] Failed!\n[Message] ${errorMsg}`);
      alert(errorMsg);
    } finally {
      setIsBulkProcessing(false);
    }
  };

  const handleBulkQueue = async () => {
    if (selectedEmails.length === 0) return;
    setIsBulkProcessing(true);
    try {
      await api.post(`/campaigns/${id}/bulk-retry`, { emails: selectedEmails });
      setSelectedEmails([]); 
      fetchCampaign(); 
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to queue bulk emails');
    } finally {
      setIsBulkProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500">
        <Loader2 className="w-8 h-8 animate-spin mr-3" /> Loading campaign details...
      </div>
    );
  }

  if (!campaign) {
    return <div className="p-8 text-center text-red-500">Campaign not found.</div>;
  }

  const recipients = campaign.recipients || [];
  
  const getRecipientName = (data: any) => {
    if (!data) return 'Unknown';
    return data['Full Name'] || data['Name'] || data['Attendee Name'] || data['Recipient Name'] || data['name'] || Object.values(data)[0] || 'Unknown';
  };

  const getRecipientImage = (r: any) => {
    if (r.generatedImageUrl) return r.generatedImageUrl;
    if (r.data) {
      const imageKey = Object.keys(r.data).find(key => {
        const val = String(r.data[key]).toLowerCase();
        return val.startsWith('http') && (val.match(/\.(jpeg|jpg|gif|png|webp)/) || val.includes('image'));
      });
      if (imageKey) return r.data[imageKey];
    }
    return null;
  };

  const filteredRecipients = recipients.filter((r: any) => {
    const name = String(getRecipientName(r.data)).toLowerCase();
    const email = String(r.data?.email || r.data?.['Email Address'] || r.data?.['Email'] || '').toLowerCase();
    const matchesSearch = name.includes(searchTerm.toLowerCase()) || email.includes(searchTerm.toLowerCase());

    if (!matchesSearch) return false;

    const isSent = r.status === 'Sent' || r.status === 'Delivered';
    const isFailed = r.status === 'Failed';
    const isPending = r.status === 'Pending' || !r.status;

    if (statusFilter === 'Sent') return isSent;
    if (statusFilter === 'Failed') return isFailed;
    if (statusFilter === 'Pending') return isPending;
    if (statusFilter === 'Checked In') return r.checkedIn === true;
    if (statusFilter === 'Not Checked In') return r.checkedIn !== true;

    return true;
  });

  const totalCount = recipients.length;
  const sentCount = recipients.filter((r: any) => r.status === 'Sent' || r.status === 'Delivered').length;
  const failedCount = recipients.filter((r: any) => r.status === 'Failed').length;
  const pendingCount = recipients.filter((r: any) => r.status === 'Pending' || !r.status).length;
  const hasImages = filteredRecipients.some((r: any) => !!getRecipientImage(r));

  const selectableRecipients = filteredRecipients.filter((r: any) => r.status === 'Pending' || r.status === 'Failed' || !r.status);
  
  const toggleSelectAll = () => {
    if (selectedEmails.length === selectableRecipients.length && selectableRecipients.length > 0) {
      setSelectedEmails([]);
    } else {
      setSelectedEmails(selectableRecipients.map((r: any) => r.data?.email || r.data?.['Email Address'] || r.data?.['Email'] || ''));
    }
  };

  const toggleSelect = (email: string) => {
    setSelectedEmails(prev => 
      prev.includes(email) ? prev.filter(e => e !== email) : [...prev, email]
    );
  };

  // ... (Keep handleExport and handleDownloadImages exactly as they are) ...

  const handleExport = () => {
    const headers = ['Name', 'Email', 'Status', 'Checked In', 'Check-in Time', 'Error', 'Sent At', 'Image URL'];
    
    const csvData = filteredRecipients.map((r: any) => {
      const name = getRecipientName(r.data);
      const email = r.data?.email || r.data?.['Email Address'] || r.data?.['Email'] || 'N/A';
      const time = r.sentAt ? new Date(r.sentAt).toLocaleString() : '-';
      const error = r.error ? `"${r.error.replace(/"/g, '""')}"` : '-';
      const checkedIn = r.checkedIn ? 'Yes' : 'No';
      const checkInTime = r.checkedInAt ? new Date(r.checkedInAt).toLocaleString() : '-';
      const imageUrl = getRecipientImage(r) || '-';
      
      return [name, email, r.status || 'Pending', checkedIn, checkInTime, error, time, imageUrl].join(',');
    });

    const csvContent = [headers.join(','), ...csvData].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `campaign_${campaign.name}_filtered_results.csv`;
    link.click();
  };

  const handleDownloadImages = async () => {
    const recipientsWithImages = filteredRecipients.filter((r: any) => !!getRecipientImage(r));
    if (recipientsWithImages.length === 0) return alert("No images found in the current filtered view.");

    setIsDownloadingZip(true);
    const zip = new JSZip();

    try {
      const promises = recipientsWithImages.map(async (r: any, index: number) => {
        const imageUrl = getRecipientImage(r);
        if (!imageUrl) return;

        try {
          const response = await fetch(imageUrl);
          if (!response.ok) throw new Error('Network response was not ok');
          const blob = await response.blob();
          
          const name = getRecipientName(r.data).replace(/[^a-z0-9]/gi, '_').toLowerCase();
          const email = r.data?.email || r.data?.['Email Address'] || `attendee_${index}`;
          const safeEmail = email.replace(/[^a-z0-9]/gi, '_').toLowerCase();
          
          zip.file(`${name}_${safeEmail}.png`, blob);
        } catch (err) {
          console.error(`Failed to fetch image for ${getRecipientName(r.data)}`, err);
        }
      });

      await Promise.all(promises);
      
      const content = await zip.generateAsync({ type: 'blob' });
      saveAs(content, `${campaign.name.replace(/[^a-z0-9]/gi, '_')}_Filtered_Images.zip`);
    } catch (err) {
      console.error("ZIP generation failed:", err);
      alert("Failed to generate ZIP file. See console for details.");
    } finally {
      setIsDownloadingZip(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto pb-24 relative">
      {/* ... (Keep header and stats exactly as they are) ... */}
      <button onClick={() => navigate('/campaigns')} className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-6 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to Campaigns
      </button>
      
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div className="flex items-center gap-4">
          {campaign.template?.imageUrl && (
            <div className="w-16 h-16 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 shadow-sm shrink-0 bg-gray-100 dark:bg-gray-800">
              <a href={campaign.template.imageUrl} target="_blank" rel="noopener noreferrer" title="View Template Image">
                <img src={campaign.template.imageUrl} alt="Template" className="w-full h-full object-cover hover:scale-105 transition-transform" />
              </a>
            </div>
          )}
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">{campaign.name}</h1>
            <div className="flex items-center gap-3">
              <span className={`px-2 py-1 rounded-md text-xs font-semibold ${
                campaign.status === 'Completed' ? 'bg-green-100 text-green-700' :
                campaign.status === 'Sending' ? 'bg-blue-100 text-blue-700' : 
                'bg-gray-100 text-gray-700'
              }`}>
                {campaign.status}
              </span>
              <span className="text-sm text-gray-500 dark:text-gray-400">Created {new Date(campaign.createdAt).toLocaleString()}</span>
            </div>
          </div>
        </div>
        
        <div className="flex flex-wrap gap-3">
          <button 
            onClick={() => setIsAddModalOpen(true)} 
            className="px-4 py-2 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-400 rounded-lg text-sm font-medium hover:bg-blue-100 dark:hover:bg-blue-900/50 flex items-center gap-2 transition-colors"
          >
            <UserPlus className="w-4 h-4"/> Add Recipients
          </button>

          {hasImages && (
            <button 
              onClick={handleDownloadImages} 
              disabled={isDownloadingZip}
              className="px-4 py-2 border border-purple-300 bg-purple-50 text-purple-700 rounded-lg text-sm font-medium hover:bg-purple-100 flex items-center gap-2 disabled:opacity-50 transition-colors"
            >
              {isDownloadingZip ? <Loader2 className="w-4 h-4 animate-spin"/> : <FileArchive className="w-4 h-4"/>} 
              {isDownloadingZip ? 'Zipping...' : 'Download Images (ZIP)'}
            </button>
          )}

          <button onClick={handleExport} className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2">
            <Download className="w-4 h-4"/> Export Excel (CSV)
          </button>
          <button onClick={fetchCampaign} className="p-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700">
            <RefreshCw className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Total Recipients</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{totalCount}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Successfully Sent</p>
          <p className="text-2xl font-bold text-green-600 dark:text-green-500">{sentCount}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Failed</p>
          <p className="text-2xl font-bold text-red-600 dark:text-red-500">{failedCount}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Pending / Queued</p>
          <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-500">{pendingCount}</p>
        </div>
      </div>

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 gap-4">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white">Recipient Log & Check-in</h2>
        
        <div className="flex flex-col sm:flex-row w-full md:w-auto items-center gap-3">
          <div className="relative w-full sm:w-40">
            <Filter className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 pl-9 pr-8 py-2 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#FFA45C] text-gray-900 dark:text-white transition-colors appearance-none"
            >
              <option value="All">All Statuses</option>
              <option value="Sent">Sent</option>
              <option value="Pending">Pending</option>
              <option value="Failed">Failed</option>
              <option value="Checked In">Checked In</option>
              <option value="Not Checked In">Not Checked In</option>
            </select>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search name or email..." 
              value={searchTerm} 
              onChange={(e) => setSearchTerm(e.target.value)} 
              className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 pl-9 pr-4 py-2 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#FFA45C] text-gray-900 dark:text-white transition-colors" 
            />
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden shadow-sm transition-colors">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[1100px]">
            <thead className="bg-gray-50 dark:bg-gray-900/50 border-b border-gray-200 dark:border-gray-700">
              <tr>
                <th className="px-4 py-4 w-12 text-center">
                  <input 
                    type="checkbox" 
                    checked={selectedEmails.length > 0 && selectedEmails.length === selectableRecipients.length}
                    onChange={toggleSelectAll}
                    disabled={selectableRecipients.length === 0}
                    className="accent-[#FFA45C] w-4 h-4 cursor-pointer disabled:opacity-50" 
                    title="Select All Pending/Failed"
                  />
                </th>
                <th className="px-4 py-4 font-medium text-gray-500 dark:text-gray-400 w-16">Image</th>
                <th className="px-4 py-4 font-medium text-gray-500 dark:text-gray-400">Name</th>
                <th className="px-4 py-4 font-medium text-gray-500 dark:text-gray-400">Email</th>
                <th className="px-4 py-4 font-medium text-gray-500 dark:text-gray-400">Status</th>
                <th className="px-4 py-4 font-medium text-gray-500 dark:text-gray-400">Check-in</th>
                <th className="px-4 py-4 font-medium text-gray-500 dark:text-gray-400 w-1/4">Error Details</th>
                <th className="px-4 py-4 font-medium text-gray-500 dark:text-gray-400 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {filteredRecipients.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">
                    No recipients match your filter.
                  </td>
                </tr>
              ) : (
                filteredRecipients.map((r: any, index: number) => {
                  const name = getRecipientName(r.data);
                  const email = r.data?.email || r.data?.['Email Address'] || r.data?.['Email'] || 'N/A';
                  const recipientImage = getRecipientImage(r);
                  const isPending = r.status === 'Pending' || !r.status;
                  const isFailed = r.status === 'Failed';
                  const isSent = r.status === 'Sent' || r.status === 'Delivered';
                  const isSelectable = isPending || isFailed;
                  const isSelected = selectedEmails.includes(email);
                  
                  return (
                    <tr key={index} className={`transition-colors ${isSelected ? 'bg-orange-50 dark:bg-orange-900/20' : 'hover:bg-gray-50 dark:hover:bg-gray-700/50'}`}>
                      
                      <td className="px-4 py-4 text-center">
                        <input 
                          type="checkbox" 
                          checked={isSelected}
                          onChange={() => toggleSelect(email)}
                          disabled={!isSelectable}
                          className="accent-[#FFA45C] w-4 h-4 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed" 
                        />
                      </td>

                      <td className="px-4 py-4">
                        {recipientImage ? (
                          <a href={recipientImage} target="_blank" rel="noopener noreferrer" title="View Image">
                            <div className="w-10 h-10 rounded-md overflow-hidden border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                              <img src={recipientImage} alt="Preview" className="w-full h-full object-cover hover:scale-110 transition-transform" onError={(e) => {
                                (e.target as HTMLImageElement).src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="%239ca3af" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>';
                                (e.target as HTMLImageElement).className = 'w-6 h-6 opacity-50';
                              }} />
                            </div>
                          </a>
                        ) : (
                          <div className="w-10 h-10 rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 flex items-center justify-center text-gray-300 dark:text-gray-600">
                            <ImageIcon className="w-5 h-5" />
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-4 font-medium text-gray-900 dark:text-white">{name}</td>
                      <td className="px-4 py-4 text-gray-600 dark:text-gray-300">{email}</td>
                      
                      <td className="px-4 py-4">
                        <span className={`px-2 py-1 rounded-md text-xs font-semibold ${
                          isSent ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                          isFailed ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' : 
                          'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'
                        }`}>
                          {r.status || 'Pending'}
                        </span>
                      </td>
                      
                      <td className="px-4 py-4">
                        {r.checkedIn ? (
                          <div className="flex items-center gap-2">
                            <span className="bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 px-2 py-1 rounded-md text-xs font-semibold">
                              Checked In
                            </span>
                            <button 
                              onClick={() => handleResetCheckIn(email)}
                              className="p-1.5 text-gray-400 hover:text-orange-500 hover:bg-orange-50 dark:hover:bg-orange-900/30 rounded-md transition-colors"
                              title="Reset QR Code (Allow re-entry)"
                            >
                              <RotateCcw className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-gray-400 dark:text-gray-500 text-xs">Not checked in</span>
                        )}
                      </td>
                      
                      <td className="px-4 py-4 text-sm text-red-500 dark:text-red-400">
                        {r.error ? (
                          <div className="flex items-start gap-1">
                            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                            <span className="break-words">{r.error}</span>
                          </div>
                        ) : isPending ? (
                          <span className="text-yellow-600 dark:text-yellow-500 text-xs italic">Waiting in queue...</span>
                        ) : (
                          <span className="text-gray-400 dark:text-gray-500">-</span>
                        )}
                      </td>

                      <td className="px-4 py-4 text-right">
                        {isSelectable && (
                          <div className="flex items-center justify-end gap-2">
                            <button 
                              onClick={() => handleRetry(email)}
                              disabled={retryingEmail === email || sendingEmail === email}
                              className="px-3 py-1.5 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg text-xs font-semibold hover:bg-gray-200 dark:hover:bg-gray-600 flex items-center gap-1.5 transition-colors disabled:opacity-50"
                              title="Add to back of queue"
                            >
                              {retryingEmail === email ? <Loader2 className="w-3 h-3 animate-spin" /> : <RotateCcw className="w-3 h-3" />}
                              Queue
                            </button>

                            <button 
                              onClick={() => handleSendNow(email)}
                              disabled={retryingEmail === email || sendingEmail === email}
                              className="px-3 py-1.5 bg-[#FFA45C] text-[#2b1500] rounded-lg text-xs font-bold hover:bg-orange-400 flex items-center gap-1.5 transition-colors disabled:opacity-50 shadow-sm"
                              title="Force send immediately"
                            >
                              {sendingEmail === email ? <Loader2 className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
                              Send Now
                            </button>
                          </div>
                        )}
                      </td>

                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* --- FLOATING BULK ACTION BAR --- */}
      {selectedEmails.length > 0 && (
        <div className="fixed bottom-24 md:bottom-8 left-1/2 -translate-x-1/2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-2xl rounded-xl px-4 py-3 flex items-center gap-3 md:gap-4 z-40 animate-in slide-in-from-bottom-4 duration-200 w-[90%] md:w-auto overflow-x-auto">
          <span className="text-sm font-semibold text-gray-700 dark:text-gray-300 whitespace-nowrap">
            {selectedEmails.length} Selected
          </span>
          <div className="w-px h-6 bg-gray-300 dark:bg-gray-600"></div>
          
          <button 
            onClick={handleBulkQueue}
            disabled={isBulkProcessing}
            className="text-sm font-semibold text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
          >
            {isBulkProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <RotateCcw className="w-4 h-4" />}
            Queue Selected
          </button>

          <button 
            onClick={handleBulkSendNow}
            disabled={isBulkProcessing}
            className="text-sm font-bold text-[#2b1500] bg-[#FFA45C] hover:bg-orange-400 px-3 py-1.5 rounded-lg flex items-center gap-1.5 whitespace-nowrap shadow-sm disabled:opacity-50"
          >
            {isBulkProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            Send Selected Now
          </button>

          <button 
            onClick={() => setSelectedEmails([])} 
            className="ml-auto md:ml-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 flex items-center justify-center w-6 h-6 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* --- FLOATING DEBUG TERMINAL --- */}
      {debugLog && (
        <div className="fixed bottom-0 left-0 right-0 z-50 p-4 bg-gray-900 border-t border-gray-700 text-gray-200 shadow-2xl">
          <div className="max-w-7xl mx-auto flex flex-col">
            <div className="flex justify-between items-center mb-2 border-b border-gray-700 pb-2">
              <div className="flex items-center gap-2 text-sm font-bold text-orange-400">
                <Terminal className="w-4 h-4" /> Frontend Debug Log
              </div>
              <button onClick={() => setDebugLog(null)} className="p-1 hover:bg-gray-800 rounded text-gray-400 hover:text-white transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            <pre className="text-xs font-mono whitespace-pre-wrap max-h-48 overflow-y-auto leading-relaxed">
              {debugLog}
            </pre>
          </div>
        </div>
      )}

      {isAddModalOpen && campaign && (
        <AddRecipientsModal 
          campaign={campaign}
          onClose={() => setIsAddModalOpen(false)}
          onSuccess={() => {
            setIsAddModalOpen(false);
            fetchCampaign(); 
            alert('New recipients added successfully!');
          }}
        />
      )}
    </div>
  );
}