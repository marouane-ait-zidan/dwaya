import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { dateKey } from '../../../src/core/time';
import type { Med } from '../../../src/core/types';
import { isolate } from '../../../src/i18n';
import { useApp } from '../../../src/state/AppContext';
import { MedSummary } from '../../../src/ui/MedSummary';
import { Btn, Confirm, Note, Page, type Ask } from '../../../src/ui/kit';

export default function MedPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, repo, version, now, changed } = useApp();
  const router = useRouter();
  const [med, setMed] = useState<Med | null>(null);
  const [ask, setAsk] = useState<Ask | null>(null);
  useEffect(() => { repo.med(id).then(setMed); }, [repo, id, version]);
  if (!med) return <Page title={t.detailsTitle}>{null}</Page>;
  const stopped = med.archivedAt !== null || (med.endDate !== null && med.endDate < dateKey(now));
  return (
    <Page
      title={t.detailsTitle}
      footer={med.archivedAt === null && (
        <Btn label={t.edit} icon="pencil" t="blue" onPress={() => router.push({ pathname: '/family/edit', params: { id: med.id } })} />
      )}
    >
      {stopped && <Note icon="bell" t="orange">{t.stopped}</Note>}
      <MedSummary med={{ ...med, times: med.times.map((x) => x.time) }} />
      {med.archivedAt === null && (
        <View>
          <Btn label={t.stopMed} icon="bell" kind="line" t="red" onPress={() => setAsk({
            title: t.stopAsk(isolate(med.name)), body: t.stopWarn, yes: t.stopYes, danger: true,
            onYes: async () => { await repo.stopMed(med.id, Date.now()); await changed(); router.back(); },
          })} />
        </View>
      )}
      <Confirm ask={ask} close={() => setAsk(null)} />
    </Page>
  );
}
