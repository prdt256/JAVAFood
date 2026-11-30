import React from 'react';
import AppLayout from '@/Layouts/AppLayout';
import MembershipExperience from '@/Components/MembershipExperience';

export default function Membership() {
    return <MembershipExperience />;
}

Membership.layout = (page: React.ReactNode) => <AppLayout activeTab="membership">{page}</AppLayout>;
