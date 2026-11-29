import { useNavigate, useParams } from 'react-router-dom';
import { LegalModal } from '@/components/public/LegalModal';
import HomePage from '@/pages/HomePage';

export default function LegalDocumentRoute() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  return (
    <>
      <HomePage />
      <LegalModal slug={slug || null} onClose={() => navigate('/', { replace: true })} />
    </>
  );
}
