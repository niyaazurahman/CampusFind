import React from 'react';
import { Bell, CheckCheck, Sparkles, ShieldCheck, FileCheck2, Info } from 'lucide-react';
import { Notification } from '../types';
import { EmptyState } from '../components/common/EmptyState';
import { api } from '../api';
import { useToast } from '../context/ToastContext';

interface NotificationsViewProps {
  notifications: Notification[];
  onRefresh: () => void;
  onNavigate: (view: string) => void;
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({
  notifications = [],
  onRefresh,
  onNavigate,
}) => {
  const { showToast } = useToast();
  const safeNotifications = Array.isArray(notifications) ? notifications : [];

  const handleMarkAllRead = async () => {
    const res = await api.notifications.markAllAsRead();
    if (res.success) {
      showToast('All notifications marked as read', 'info');
      onRefresh();
    }
  };

  const handleNotificationClick = async (notif: Notification) => {
    if (!notif.read) {
      await api.notifications.markAsRead(notif.id);
      onRefresh();
    }
    if (notif.type === 'MATCH_FOUND') {
      onNavigate('matches');
    } else if (notif.type === 'CLAIM_STATUS') {
      onNavigate('my-claims');
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'MATCH_FOUND':
        return <Sparkles className="w-4 h-4 text-amber-500" />;
      case 'CLAIM_STATUS':
        return <FileCheck2 className="w-4 h-4 text-emerald-500" />;
      case 'ITEM_RETURNED':
        return <ShieldCheck className="w-4 h-4 text-teal-500" />;
      default:
        return <Info className="w-4 h-4 text-blue-500" />;
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-16">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Activity & Recovery Alerts
            </h1>
            <p className="text-xs text-slate-500">
              Real-time updates regarding match detections, claim decisions, and campus alerts.
            </p>
          </div>
        </div>

        {safeNotifications.some((n) => !n.read) && (
          <button
            onClick={handleMarkAllRead}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            <span>Mark all read</span>
          </button>
        )}
      </div>

      {safeNotifications.length === 0 ? (
        <EmptyState
          title="No Notifications"
          description="You are completely caught up! Updates regarding your lost or found reports will show up here."
        />
      ) : (
        <div className="space-y-2.5">
          {safeNotifications.map((notif) => (
            <div
              key={notif.id}
              onClick={() => handleNotificationClick(notif)}
              className={`p-4 rounded-2xl border transition cursor-pointer flex items-start gap-3.5 ${
                !notif.read
                  ? 'bg-emerald-50/50 border-emerald-200 shadow-2xs hover:bg-emerald-50'
                  : 'bg-white border-slate-200/80 hover:bg-slate-50'
              }`}
            >
              <div className="p-2 rounded-xl bg-white border border-slate-100 shadow-2xs shrink-0 mt-0.5">
                {getIcon(notif.type)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-bold text-slate-900 text-xs sm:text-sm">{notif.title}</h4>
                  <span className="text-[10px] text-slate-400 whitespace-nowrap">
                    {new Date(notif.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}{' '}
                    • {new Date(notif.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{notif.message}</p>
                {!notif.read && (
                  <span className="inline-block mt-2 text-[10px] font-bold text-emerald-700 bg-emerald-100/70 px-2 py-0.5 rounded-md">
                    New Update
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
