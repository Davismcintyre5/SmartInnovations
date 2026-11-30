import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowUpRight, BriefcaseBusiness, MapPin } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Alert } from '@/components/ui/Alert';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Card, CardBody } from '@/components/ui/Card';
import { ContactOwnerButton } from '@/components/public/ContactOwnerButton';
import { Spinner } from '@/components/ui/Spinner';
import { getInnovator } from '@/api/public/innovators';
import type { PublicInnovatorProfileResponse } from '@/types';

function getExternalUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

export default function InnovatorProfilePage() {
  const { id } = useParams<{ id: string }>();
  const [result, setResult] = useState<PublicInnovatorProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setError('Innovator profile not found');
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setError(null);
    getInnovator(id)
      .then((response) => {
        if (!response?.profile?.id) throw new Error('Innovator profile not found');
        if (active) setResult(response);
      })
      .catch((e) => {
        if (active) setError(e instanceof Error ? e.message : 'Failed to load innovator profile');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  if (loading) return <div className="flex justify-center py-20"><Spinner /></div>;
  if (error || !result) {
    return (
      <div className="container space-y-4 py-10">
        <Alert variant="danger">{error || 'Innovator profile not found'}</Alert>
        <Link to="/innovations" className="inline-flex">
          <span className="inline-flex h-10 items-center gap-2 rounded-md border border-gray-300 px-4 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800">
            <ArrowLeft size={16} /> Back to innovations
          </span>
        </Link>
      </div>
    );
  }

  const { profile, innovations } = result;
  const linkedinUrl = profile.linkedinUrl ? getExternalUrl(profile.linkedinUrl) : null;
  const portfolioUrl = profile.portfolioUrl ? getExternalUrl(profile.portfolioUrl) : null;

  return (
    <article className="container space-y-8 py-10 sm:py-14">
      <Link to="/innovations" className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-brand-600 dark:text-gray-400 dark:hover:text-brand-400">
        <ArrowLeft size={16} /> All innovations
      </Link>

      <Card>
        <CardBody className="flex flex-col gap-6 p-6 sm:flex-row sm:items-start sm:p-8">
          <Avatar src={profile.avatarUrl} name={profile.fullName} size="xl" />
          <div className="min-w-0 flex-1 space-y-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">{profile.fullName}</h1>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm text-gray-600 dark:text-gray-400">
                {profile.profession && (
                  <span className="inline-flex items-center gap-1.5">
                    <BriefcaseBusiness size={15} /> {profile.profession}
                    {profile.field && ` · ${profile.field.name}`}
                  </span>
                )}
                {profile.location && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={15} /> {profile.location}
                  </span>
                )}
              </div>
            </div>

            {profile.bio && (
              <p className="whitespace-pre-wrap leading-relaxed text-gray-700 dark:text-gray-300">{profile.bio}</p>
            )}
            {profile.skills.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {profile.skills.map((skill) => <Badge key={skill}>{skill}</Badge>)}
              </div>
            )}
            {(profile.email || profile.phone || profile.whatsapp || linkedinUrl || portfolioUrl) && (
              <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
                {profile.email && <a className="text-brand-600 hover:underline dark:text-brand-400" href={`mailto:${profile.email}`}>{profile.email}</a>}
                {profile.phone && <a className="text-brand-600 hover:underline dark:text-brand-400" href={`tel:${profile.phone}`}>{profile.phone}</a>}
                {profile.whatsapp && <a className="text-brand-600 hover:underline dark:text-brand-400" href={`https://wa.me/${profile.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noreferrer">WhatsApp</a>}
                {linkedinUrl && <a className="inline-flex items-center gap-1 text-brand-600 hover:underline dark:text-brand-400" href={linkedinUrl} target="_blank" rel="noreferrer">LinkedIn <ArrowUpRight size={14} /></a>}
                {portfolioUrl && <a className="inline-flex items-center gap-1 text-brand-600 hover:underline dark:text-brand-400" href={portfolioUrl} target="_blank" rel="noreferrer">Portfolio <ArrowUpRight size={14} /></a>}
              </div>
            )}
            {profile.allowCollaborationRequests && innovations[0] && (
              <div className="max-w-xs">
                <ContactOwnerButton
                  ownerId={profile.id}
                  ownerName={profile.fullName}
                  innovationId={innovations[0]?.id ?? ''}
                  innovationTitle={innovations[0]?.title ?? 'your work'}
                  allowRequests
                />
              </div>
            )}
            {!profile.allowCollaborationRequests && (
              <p className="text-sm text-gray-500 dark:text-gray-400">
                This innovator is not accepting contact requests right now.
              </p>
            )}
          </div>
        </CardBody>
      </Card>

      <section className="space-y-4">
        <div>
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Published innovations</h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {innovations.length} public project{innovations.length === 1 ? '' : 's'}
          </p>
        </div>
        {innovations.length === 0 ? (
          <p className="rounded-lg border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
            No public innovations yet.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {innovations.map((innovation) => (
              <Link key={innovation.id} to={`/innovations/${innovation.id}`} className="group">
                <Card hover className="h-full overflow-hidden">
                  {innovation.images[0]?.url && (
                    <img src={innovation.images[0].url} alt="" loading="lazy" className="h-48 w-full object-cover" />
                  )}
                  <CardBody>
                    <p className="text-sm font-medium text-brand-600 dark:text-brand-400">{innovation.field?.name ?? 'Innovation'}</p>
                    <h3 className="mt-1 text-lg font-semibold text-gray-900 group-hover:text-brand-600 dark:text-gray-100 dark:group-hover:text-brand-400">
                      {innovation.title}
                    </h3>
                    <p className="mt-2 line-clamp-2 text-sm text-gray-600 dark:text-gray-400">{innovation.oneLiner}</p>
                  </CardBody>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>
    </article>
  );
}
