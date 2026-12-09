import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { mediaUrl } from '@/lib/api';
import { eyeKey, formatDate, pct } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import { colors, labelColors, radius, space, statusStyle } from '@/lib/theme';
import type { Scan } from '@/lib/types';

import { Badge, Segmented } from './ui';

export function StatusBadge({ status }: { status: Scan['status'] }) {
  const { t } = useI18n();
  const st = statusStyle[status];
  return <Badge text={t(`status_${status}`)} color={st.color} bg={st.bg} />;
}

export function LabelPill({ label }: { label: string }) {
  const { label: tr } = useI18n();
  const c = labelColors[label] ?? colors.primary;
  return (
    <View style={[s.pill, { backgroundColor: c + '1A' }]}>
      <View style={[s.dot, { backgroundColor: c }]} />
      <Text style={[s.pillText, { color: c }]}>{tr(label)}</Text>
    </View>
  );
}

export function ScanListItem({ scan, onPress, showPatient }: { scan: Scan; onPress: () => void; showPatient?: boolean }) {
  const { t, lang, isRTL } = useI18n();
  const label = scan.final_label ?? scan.predicted_label;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.item, pressed && { opacity: 0.85 }]}>
      <Image source={{ uri: mediaUrl(scan.image_url) }} style={s.thumb} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={s.itemTitle} numberOfLines={1}>
          {showPatient ? `${scan.patient.name}${scan.patient.age ? `, ${scan.patient.age}` : ''}` : t(eyeKey(scan.eye))}
        </Text>
        <LabelPill label={label} />
        <Text style={s.itemMeta}>{t(scan.scan_type === 'external' ? 'typeExternalShort' : 'typeFundusShort')} · {formatDate(scan.created_at, lang)} · {t('aiShort', { p: pct(scan.confidence) })}</Text>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 8 }}>
        <StatusBadge status={scan.status} />
        <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={18} color={colors.muted} />
      </View>
    </Pressable>
  );
}

export function ProbabilityBars({ probabilities, highlight }: { probabilities: Record<string, number>; highlight: string }) {
  const { label } = useI18n();
  const entries = Object.entries(probabilities).sort((a, b) => b[1] - a[1]);
  return (
    <View style={{ gap: 12 }}>
      {entries.map(([name, p]) => {
        const c = labelColors[name] ?? colors.primary;
        return (
          <View key={name}>
            <View style={s.barHead}>
              <Text style={[s.barName, name === highlight && { fontWeight: '700', color: colors.ink }]}>{label(name)}</Text>
              <Text style={s.barPct}>{pct(p)}</Text>
            </View>
            <View style={s.track}>
              <View style={[s.fill, { width: `${Math.max(p * 100, 1)}%`, backgroundColor: c }]} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

export function ScanImage({ scan }: { scan: Scan }) {
  const { t } = useI18n();
  const [view, setView] = useState<'image' | 'heatmap'>('heatmap');
  const uri = mediaUrl(view === 'heatmap' && scan.heatmap_url ? scan.heatmap_url : scan.image_url);
  return (
    <View>
      <Image source={{ uri }} style={s.big} resizeMode="contain" />
      {scan.heatmap_url ? (
        <>
          <View style={{ height: space.sm }} />
          <Segmented
            value={view}
            onChange={setView}
            options={[{ value: 'heatmap', label: t('heatmapTab') }, { value: 'image', label: t('originalTab') }]}
          />
          {view === 'heatmap' ? (
            <Text style={s.caption}>{t('heatmapCaption')}</Text>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  pillText: { fontSize: 13, fontWeight: '700' },
  item: {
    flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.card, padding: 12,
    borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, marginBottom: space.sm,
  },
  thumb: { width: 64, height: 64, borderRadius: radius.sm, backgroundColor: '#000' },
  itemTitle: { fontSize: 16, fontWeight: '600', color: colors.ink },
  itemMeta: { fontSize: 12, color: colors.muted },
  barHead: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  barName: { fontSize: 14, color: colors.muted },
  barPct: { fontSize: 14, fontWeight: '600', color: colors.ink },
  track: { height: 8, backgroundColor: '#EDF2F5', borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
  big: { width: '100%', aspectRatio: 1, borderRadius: radius.md, backgroundColor: '#000' },
  caption: { fontSize: 13, color: colors.muted, textAlign: 'center', marginTop: -6 },
});
