import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { RoleGate } from '@/components/RoleGate';
import { Banner, Button, Card, Input, Row, Screen, SectionLabel, Segmented } from '@/components/ui';
import { api } from '@/lib/api';
import { type Key, useI18n } from '@/lib/i18n';
import { colors, radius, space } from '@/lib/theme';
import type { ScanType } from '@/lib/types';

type Picked = { uri: string; mimeType?: string | null; fileName?: string | null };

const TYPES: { value: ScanType; title: Key; sub: Key; icon: keyof typeof Ionicons.glyphMap }[] = [
  { value: 'external', title: 'typeExternal', sub: 'typeExternalSub', icon: 'camera-outline' },
  { value: 'fundus', title: 'typeFundus', sub: 'typeFundusSub', icon: 'scan-circle-outline' },
];

export default function NewScan() {
  const { t } = useI18n();
  const [scanType, setScanType] = useState<ScanType>('external');
  const [image, setImage] = useState<Picked | null>(null);
  const [eye, setEye] = useState<'left' | 'right' | 'unknown'>('unknown');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function pick(source: 'camera' | 'library') {
    setError('');
    if (source === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return setError(t('cameraPermission'));
    }
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.9, allowsEditing: true, aspect: [1, 1] };
    const res = source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
    if (!res.canceled && res.assets?.[0]) {
      const a = res.assets[0];
      setImage({ uri: a.uri, mimeType: a.mimeType, fileName: a.fileName });
    }
  }

  async function analyze() {
    if (!image) return;
    setBusy(true);
    setError('');
    try {
      const scan = await api.uploadScan(image, scanType, eye, notes.trim() || undefined);
      router.replace(`/scan/${scan.id}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <RoleGate role="patient">
      <Screen>
        <SectionLabel>{t('scanTypeQuestion')}</SectionLabel>
        {TYPES.map((type) => {
          const active = scanType === type.value;
          return (
            <Pressable key={type.value} onPress={() => setScanType(type.value)} style={[s.type, active && s.typeActive]}>
              <View style={[s.typeIcon, active && { backgroundColor: colors.primary }]}>
                <Ionicons name={type.icon} size={26} color={active ? '#fff' : colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[s.typeTitle, active && { color: colors.primaryDark }]}>{t(type.title)}</Text>
                <Text style={s.typeSub}>{t(type.sub)}</Text>
              </View>
              <Ionicons name={active ? 'radio-button-on' : 'radio-button-off'} size={22} color={active ? colors.primary : colors.border} />
            </Pressable>
          );
        })}

        <View style={{ height: space.sm }} />
        <Banner text={scanType === 'external' ? t('externalTip') : t('fundusTip')} />
        {error ? <Banner kind="error" text={error} /> : null}

        <Card style={{ alignItems: 'center' }}>
          {image ? (
            <Image source={{ uri: image.uri }} style={s.preview} />
          ) : (
            <View style={s.placeholder}>
              <Ionicons name="image-outline" size={48} color={colors.border} />
              <Text style={{ color: colors.muted, marginTop: 8 }}>{t('noImage')}</Text>
            </View>
          )}
          <Row style={{ marginTop: space.md, alignSelf: 'stretch' }}>
            {Platform.OS !== 'web' ? (
              <Button title={t('camera')} icon="camera-outline" variant="outline" onPress={() => pick('camera')} style={{ flex: 1 }} />
            ) : null}
            <Button title={image ? t('change') : t('choosePhoto')} icon="images-outline" variant="outline" onPress={() => pick('library')} style={{ flex: 1 }} />
          </Row>
        </Card>

        <SectionLabel>{t('whichEye')}</SectionLabel>
        <Segmented
          value={eye}
          onChange={setEye}
          options={[{ value: 'left', label: t('left') }, { value: 'right', label: t('right') }, { value: 'unknown', label: t('notSure') }]}
        />
        <Input label={t('notesForDoctor')} value={notes} onChangeText={setNotes} multiline placeholder={t('notesPlaceholder')} />

        <Button title={busy ? t('analyzing') : t('analyze')} icon="sparkles-outline" onPress={analyze} loading={busy} disabled={!image} />
      </Screen>
    </RoleGate>
  );
}

const s = StyleSheet.create({
  type: {
    flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, marginBottom: space.sm,
    borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.card,
  },
  typeActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  typeIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft },
  typeTitle: { fontSize: 16, fontWeight: '700', color: colors.ink },
  typeSub: { fontSize: 13, color: colors.muted, marginTop: 2 },
  preview: { width: '100%', aspectRatio: 1, borderRadius: radius.md, backgroundColor: '#000' },
  placeholder: { width: '100%', aspectRatio: 1.4, borderRadius: radius.md, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
});
