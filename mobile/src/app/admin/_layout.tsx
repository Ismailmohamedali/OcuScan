import { TabsFor } from '@/components/TabsFor';

export default function AdminLayout() {
  return (
    <TabsFor
      role="admin"
      tabs={[
        { name: 'index', title: 'Dashboard', icon: 'stats-chart-outline' },
        { name: 'users', title: 'Users', icon: 'people-outline' },
        { name: 'profile', title: 'Account', icon: 'person-outline' },
      ]}
    />
  );
}
