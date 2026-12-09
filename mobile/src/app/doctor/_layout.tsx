import { TabsFor } from '@/components/TabsFor';

export default function DoctorLayout() {
  return (
    <TabsFor
      role="doctor"
      tabs={[
        { name: 'index', title: 'Review queue', icon: 'list-outline' },
        { name: 'reviewed', title: 'My reviews', icon: 'checkmark-done-outline' },
        { name: 'profile', title: 'Account', icon: 'person-outline' },
      ]}
    />
  );
}
