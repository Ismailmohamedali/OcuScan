import { TabsFor } from '@/components/TabsFor';

export default function DoctorLayout() {
  return (
    <TabsFor
      role="doctor"
      tabs={[
        { name: 'index', title: 'reviewQueue', icon: 'list-outline' },
        { name: 'reviewed', title: 'myReviews', icon: 'checkmark-done-outline' },
        { name: 'profile', title: 'account', icon: 'person-outline' },
      ]}
    />
  );
}
