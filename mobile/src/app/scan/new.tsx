import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';

import { RoleGate } from '@/components/RoleGate';
import { Banner, Button, Card, Input, Row, Screen, SectionLabel, Segmented } from '@/components/ui';
import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { colors, radius, space } from '@/lib/theme';

type Picked = { uri: string; mimeType?: string | null; fileName?: string | null };

export default function NewScan() {
  const { t } = useI18n();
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
      const scan = await api.uploadScan(image, eye, notes.trim() || undefined);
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
        <Banner text={t('fundusTip')} />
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
  preview: { width: '100%', aspectRatio: 1, borderRadius: radius.md, backgroundColor: '#000' },
  placeholder: { width: '100%', aspectRatio: 1.4, borderRadius: radius.md, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
});
