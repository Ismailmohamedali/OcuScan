import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { Banner, Button, Card, Input, Row, Screen, Title } from '@/components/ui';
import { api, getDefaultServerUrl, getServerUrl, setServerUrl } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { colors } from '@/lib/theme';

export default function ServerSettings() {
  const { t } = useI18n();
  const [url, setUrl] = useState(getServerUrl());
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function test() {
    setBusy(true);
    setResult(null);
    await setServerUrl(url);
    try {
      const h = await api.health();
      setResult({ ok: true, text: h.model.mode === 'demo' ? t('connectedDemo') : t('connectedModel', { v: h.model.version }) });
    } catch (e) {
      setResult({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Title sub={t('serverSub')}>{t('serverTitle')}</Title>
      {result ? <Banner kind={result.ok ? 'info' : 'error'} text={result.text} /> : null}
      <Card>
        <Input label={t('serverUrl')} value={url} onChangeText={setUrl} autoCapitalize="none" autoCorrect={false} placeholder="http://192.168.1.7:8000" />
        <Row>
          <Button title={t('testSave')} onPress={test} loading={busy} style={{ flex: 1 }} />
          <Button title={t('reset')} variant="outline" onPress={() => setUrl(getDefaultServerUrl())} style={{ flex: 1 }} />
        </Row>
      </Card>
      <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 20 }}>
        {t('serverTip')}
      </Text>
      <Button title={t('done')} variant="ghost" onPress={() => router.back()} style={{ marginTop: 12 }} />
    </Screen>
  );
}
