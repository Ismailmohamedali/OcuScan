import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { Banner, Button, Card, Input, Row, Screen, Title } from '@/components/ui';
import { api, getDefaultServerUrl, getServerUrl, setServerUrl } from '@/lib/api';
import { colors } from '@/lib/theme';

export default function ServerSettings() {
  const [url, setUrl] = useState(getServerUrl());
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function test() {
    setBusy(true);
    setResult(null);
    await setServerUrl(url);
    try {
      const h = await api.health();
      setResult({ ok: true, text: `Connected ✓  Model: ${h.model.mode === 'demo' ? 'DEMO mode (no trained model yet)' : h.model.version}` });
    } catch (e) {
      setResult({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Title sub="The address of the computer running the OcuScan backend.">Server</Title>
      {result ? <Banner kind={result.ok ? 'info' : 'error'} text={result.text} /> : null}
      <Card>
        <Input label="Server URL" value={url} onChangeText={setUrl} autoCapitalize="none" autoCorrect={false} placeholder="http://192.168.1.7:8000" />
        <Row>
          <Button title="Test & save" onPress={test} loading={busy} style={{ flex: 1 }} />
          <Button title="Reset" variant="outline" onPress={() => setUrl(getDefaultServerUrl())} style={{ flex: 1 }} />
        </Row>
      </Card>
      <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 20 }}>
        Tip: on a real phone, use your computer's Wi-Fi IP address (phone and computer must be on the same network).
        Start the backend with: uvicorn app.main:app --host 0.0.0.0
      </Text>
      <Button title="Done" variant="ghost" onPress={() => router.back()} style={{ marginTop: 12 }} />
    </Screen>
  );
}
