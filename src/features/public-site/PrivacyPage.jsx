import { useDB, useTitle } from '../../hooks/useData';
import { PolicyPage } from './PolicyPage';

export default function PrivacyPage() {
  useTitle('Privacy');
  const db = useDB();
  const p = db.settings.policies || {};
  const sections = [
    { id: 'overview', heading: 'Overview', paras: [p.privacy] },
    { id: 'what-we-collect', heading: 'Information collected', paras: ['SAMPLE WORDING — When you request a booking, Rentel Rexx collects your name, email, phone number, preferred contact method and journey details (addresses, dates, flight information and passenger requirements).'] },
    { id: 'how-we-use', heading: 'How information is used', paras: ['SAMPLE WORDING — Details are used to review and confirm your booking, assign a chauffeur and vehicle, contact you about your trip and respond to enquiries.'] },
    { id: 'sharing', heading: 'Sharing and storage', paras: ['SAMPLE WORDING — Information is shared only with the people needed to deliver your trip. Storage, retention and disclosure arrangements are to be confirmed by Rentel Rexx.'] },
    { id: 'your-choices', heading: 'Access and correction', paras: ['SAMPLE WORDING — You can ask to access or correct your personal information by contacting Rentel Rexx.'] },
    { id: 'demo', heading: 'About this demonstration', paras: ['This website is a frontend demonstration. Information you enter is stored only in this browser and is not sent to Rentel Rexx.'] },
  ];
  return <PolicyPage title="Privacy notice" intro="How Rentel Rexx handles personal information — sample wording pending the approved notice." sections={sections} />;
}
