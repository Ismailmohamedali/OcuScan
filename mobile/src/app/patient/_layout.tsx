import { TabsFor } from '@/components/TabsFor';

export default function PatientLayout() {
  return (
    <TabsFor
      role="patient"
      tabs={[
        { name: 'index', title: 'Home', icon: 'home-outline' },
        { name: 'history', title: 'My scans', icon: 'time-outline' },
        { name: 'profile', title: 'Profile', icon: 'person-outline' },
      ]}
    />
  );
}
