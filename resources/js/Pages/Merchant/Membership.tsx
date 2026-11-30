import React from 'react';
import MerchantLayout from '@/Layouts/MerchantLayout';
import MembershipExperience from '@/Components/MembershipExperience';

export default function MerchantMembership() {
    return <MembershipExperience embeddedInMerchant />;
}

MerchantMembership.layout = (page: React.ReactNode) => <MerchantLayout activeNav="membership">{page}</MerchantLayout>;
