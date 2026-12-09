import { TabsFor } from '@/components/TabsFor';

export default function PatientLayout() {
  return (
    <TabsFor
      role="patient"
      tabs={[
        { name: 'index', title: 'home', icon: 'home-outline' },
        { name: 'history', title: 'myScans', icon: 'time-outline' },
        { name: 'profile', title: 'profile', icon: 'person-outline' },
      ]}
    />
  );
}
