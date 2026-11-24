import React from 'react';
import { View, Text, Pressable } from '@/tw';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ShieldAlert,
  CreditCard,
  FileText,
  Receipt,
  Bell,
  Smartphone,
} from 'lucide-react-native';
import { NotificationItem } from '../types';

interface NotificationRowProps {
  item: NotificationItem;
  onPress: () => void;
}

export const NotificationRow: React.FC<NotificationRowProps> = ({ item, onPress }) => {
  const isUnread = !item.readAt;

  const getIcon = (type: string, category: string) => {
    if (category === 'security') {
      if (type.includes('device')) {
        return {
          icon: <Smartphone size={18} color="#EF4444" />,
          bg: 'bg-[#EF4444]/15',
          border: 'border-[#EF4444]/30',
        };
      }
      return {
        icon: <ShieldAlert size={18} color="#EF4444" />,
        bg: 'bg-[#EF4444]/15',
        border: 'border-[#EF4444]/30',
      };
    }
    if (type.includes('credit') || type.includes('received')) {
      return {
        icon: <ArrowDownLeft size={18} color="#10B981" />,
        bg: 'bg-[#10B981]/15',
        border: 'border-[#10B981]/30',
      };
    }
    if (type.includes('transfer') || type.includes('sent')) {
      return {
        icon: <ArrowUpRight size={18} color="#38BDF8" />,
        bg: 'bg-[#38BDF8]/15',
        border: 'border-[#38BDF8]/30',
      };
    }
    if (type.includes('bill')) {
      return {
        icon: <Receipt size={18} color="#F59E0B" />,
        bg: 'bg-[#F59E0B]/15',
        border: 'border-[#F59E0B]/30',
      };
    }
    if (type.includes('statement')) {
      return {
        icon: <FileText size={18} color="#A855F7" />,
        bg: 'bg-[#A855F7]/15',
        border: 'border-[#A855F7]/30',
      };
    }
    if (type.includes('card')) {
      return {
        icon: <CreditCard size={18} color="#06B6D4" />,
        bg: 'bg-[#06B6D4]/15',
        border: 'border-[#06B6D4]/30',
      };
    }
    return {
      icon: <Bell size={18} color="#94A3B8" />,
      bg: 'bg-white/10',
      border: 'border-white/15',
    };
  };

  const { icon, bg, border } = getIcon(item.type, item.category);

  // Time format
  const formatTime = (isoString: string) => {
    const date = new Date(isoString);
    const now = new Date();
    const diffHours = (now.getTime() - date.getTime()) / (1000 * 3600);

    if (diffHours < 1) {
      const mins = Math.max(1, Math.round((now.getTime() - date.getTime()) / (1000 * 60)));
      return `${mins}m ago`;
    }
    if (diffHours < 24) {
      return `${Math.round(diffHours)}h ago`;
    }
    const days = Math.round(diffHours / 24);
    if (days === 1) return 'Yesterday';
    return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  };

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${item.title}, ${isUnread ? 'Unread' : 'Read'}`}
      className={`flex-row items-start gap-3 p-4 rounded-2xl border mb-3 ${
        isUnread
          ? 'bg-[#142036]/90 border-white/20'
          : 'bg-[#101828]/50 border-white/5 opacity-85'
      }`}
    >
      {/* Icon Circle */}
      <View className={`w-10 h-10 rounded-xl items-center justify-center border ${bg} ${border}`}>
        {icon}
      </View>

      {/* Main Content */}
      <View className="flex-1 pr-1">
        <View className="flex-row items-center justify-between mb-0.5">
          <View className="flex-row items-center gap-2 flex-1 pr-2">
            <Text
              className={`text-xs ${
                isUnread ? 'font-black text-white' : 'font-bold text-[#CBD5E1]'
              }`}
            >
              {item.title}
            </Text>
            {item.category === 'security' && (
              <View className="bg-[#EF4444]/15 px-1.5 py-0.5 rounded">
                <Text className="text-[8px] font-black text-[#EF4444] uppercase">
                  SECURITY
                </Text>
              </View>
            )}
          </View>
          <Text className="text-[10px] text-[#64748B] font-mono">
            {formatTime(item.createdAt)}
          </Text>
        </View>

        <Text
          className={`text-xs ${
            isUnread ? 'text-[#CBD5E1]' : 'text-[#94A3B8]'
          }`}
          style={{ lineHeight: 18 }}
        >
          {item.body}
        </Text>
      </View>

      {/* Unread indicator dot */}
      {isUnread && (
        <View className="w-2.5 h-2.5 rounded-full bg-[#38BDF8] mt-1 shadow-sm" />
      )}
    </Pressable>
  );
};
