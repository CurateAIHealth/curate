'use client';

import axios from 'axios';
import { useEffect, useMemo, useState } from 'react';

type HCAEnrollmentFormProps = {
  form: Record<string, any>;
  profilePic?: string;
  onSignedFormUploaded: (url: string) => void;
  onReadyChange: (ready: boolean) => void;
};

const formatLabel = (key: string) =>
  key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const formatValue = (value: any): string => {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (Array.isArray(value)) {
    return value.length ? value.map((item) => formatValue(item)).join(', ') : '—';
  }
  if (typeof value === 'object') {
    return Object.entries(value)
      .map(([key, item]) => `${formatLabel(key)}: ${formatValue(item)}`)
      .join(' | ');
  }
  return String(value);
};

export default function HCAEnrollmentForm({
  form,
  profilePic,
  onSignedFormUploaded,
  onReadyChange,
}: HCAEnrollmentFormProps) {
  const [printedSnapshot, setPrintedSnapshot] = useState('');
  const [signedFormUrl, setSignedFormUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const currentSnapshot = useMemo(
    () => JSON.stringify({ form, profilePic: profilePic || '' }),
    [form, profilePic]
  );

  const currentFormPrinted =
    printedSnapshot !== '' && printedSnapshot === currentSnapshot;
  const ready = currentFormPrinted && !!signedFormUrl && !uploading;

  useEffect(() => {
    onReadyChange(ready);
  }, [ready, onReadyChange]);

const handlePrint = () => {
  setError('');

  setSignedFormUrl('');
  onSignedFormUploaded('');
  setPrintedSnapshot(currentSnapshot);

  const printElement = document.getElementById(
    'hca-enrollment-print'
  );

  if (!printElement) {
    setError('Enrollment form not found.');
    return;
  }

  // Open a separate print window
  const printWindow = window.open(
    '',
    '_blank',
    'width=900,height=700'
  );

  if (!printWindow) {
    setError('Please allow pop-ups to print the enrollment form.');
    return;
  }

  // Copy existing Next.js and Tailwind styles
  const styles = Array.from(
    document.querySelectorAll('style, link[rel="stylesheet"]')
  )
    .map((node) => {
      if (node instanceof HTMLLinkElement) {
        return `<link rel="stylesheet" href="${node.href}" />`;
      }
      return node.outerHTML;
    })
    .join('\n');

  // Clone only the enrollment form
  const clonedForm = printElement.cloneNode(true) as HTMLElement;
// Generate dynamic PDF filename
const candidateName = [
  form?.firstName,
  form?.lastName,
  form?.surname,
]
  .filter(Boolean)
  .join('_')
  .replace(/[^a-zA-Z0-9_-]/g, '');

const fileName = `${candidateName || 'Candidate'}`;

// Set document title (used as PDF filename)
printWindow.document.title = fileName;
  clonedForm.id = 'hca-enrollment-print';

  printWindow.document.open();

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>${fileName} Enrollment Form</title>
        ${styles}

        <style>
          @page {
            size: A4;
            margin: 14mm;
          }

          html, body {
            margin: 0;
            padding: 0;
            width: 100%;
            background: white;
            color: black;
          }

          #hca-enrollment-print {
            display: block !important;
            position: relative !important;
            width: 100% !important;
            height: auto !important;
            visibility: visible !important;
            color: black !important;
            background: white !important;
            font-size: 10px !important;
          }

          #hca-enrollment-print * {
            visibility: visible !important;
          }

          #hca-enrollment-print .signature-page {
            break-before: page;
            page-break-before: always;
          }

          #hca-enrollment-print .field-row,
          #hca-enrollment-print img {
            break-inside: avoid;
            page-break-inside: avoid;
          }

          #hca-enrollment-print,
          #hca-enrollment-print * {
            box-shadow: none !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
        </style>
      </head>

      <body>
        ${clonedForm.outerHTML}
      </body>
    </html>
  `);

  printWindow.document.close();

  // Wait for styles and images before printing
  printWindow.onload = async () => {
    await printWindow.document.fonts.ready;

    const images = Array.from(
      printWindow.document.images
    );

    await Promise.all(
      images.map((img) =>
        img.decode().catch(() => undefined)
      )
    );

    printWindow.focus();
    printWindow.print();
  };

  printWindow.onafterprint = () => {
    printWindow.close();
  };
};


  const handleSignedFormUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];
    if (!allowedTypes.includes(file.type)) {
      setError('Please upload a PDF, JPG, or PNG scan.');
      event.target.value = '';
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('The signed form must be 10 MB or smaller.');
      event.target.value = '';
      return;
    }

    const body = new FormData();
    body.append('file', file);

    try {
      setUploading(true);
      setError('');
      const response = await axios.post('/api/Upload', body, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const uploadedUrl = response.data?.url;
      if (!uploadedUrl) throw new Error('Upload completed without returning a file URL.');

      setSignedFormUrl(uploadedUrl);
      onSignedFormUploaded(uploadedUrl);
    } catch (uploadError: any) {
      setError(
        uploadError?.response?.data?.message ||
          uploadError?.message ||
          'Could not upload the signed enrollment form.'
      );
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

const printableFields = Object.entries(form || {}).filter(
  ([key]) =>
    ![
      'ProfilePic',
      'profilePic',
      'password',
      'confirmPassword',
      'Password',
      'Confirm Password',
    ].includes(key)
);
  return (
    <>
    
<style jsx global>{`
  @media print {
    #hca-enrollment-print {
      display: block !important;
    }

    #hca-enrollment-print .signature-page {
      break-before: page;
      page-break-before: always;
    }

    #hca-enrollment-print .field-row,
    #hca-enrollment-print img {
      break-inside: avoid;
      page-break-inside: avoid;
    }
  }
`}</style>


      <div className="mx-auto mt-8 w-full max-w-3xl rounded-2xl border border-teal-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-bold text-gray-800">HCA Enrollment Form Verification</h2>
        <p className="mt-2 text-sm text-gray-600">
          Print the completed details, collect the candidate's signature and both thumb impressions, then upload the scanned copy.
        </p>

        <button
          type="button"
          onClick={handlePrint}
          className="mt-5 w-full rounded-xl bg-teal-600 px-5 py-3 font-semibold text-white hover:bg-teal-700"
        >
          Print HCA Enrollment Form
        </button>

        {currentFormPrinted && (
          <p className="mt-3 rounded-lg bg-green-50 p-3 text-sm text-green-700">
            The current registration details have been prepared for printing.
          </p>
        )}

        {!currentFormPrinted && printedSnapshot && (
          <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
            Registration details changed after printing. Print the updated form again.
          </p>
        )}

        <div className="mt-5 border-t pt-5">
          <label className="mb-2 block text-sm font-semibold text-gray-700">
            Upload Signed HCA Enrollment Form
          </label>
          <input
            type="file"
            accept="application/pdf,image/jpeg,image/png"
            onChange={handleSignedFormUpload}
            disabled={!currentFormPrinted || uploading}
            className="w-full rounded-lg border border-gray-300 p-3 disabled:cursor-not-allowed disabled:bg-gray-100"
          />
          {uploading && <p className="mt-2 text-sm text-teal-700">Uploading signed form...</p>}
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
          {signedFormUrl && (
            <a
              href={signedFormUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-block text-sm font-semibold text-blue-600 underline"
            >
              View uploaded signed enrollment form
            </a>
          )}
          {ready && (
            <p className="mt-3 rounded-lg bg-green-50 p-3 text-sm font-medium text-green-700">
              Signed form uploaded. Registration can now continue.
            </p>
          )}
        </div>
      </div>

      <div id="hca-enrollment-print" className="hidden">
        <div className="mb-5 border-b-2 border-black pb-4 text-center">
          <h1 className="text-2xl font-bold">CURATE HEALTH SERVICES</h1>
          <p className="text-sm">Healthcare Assistant Enrollment Form</p>
          <h2 className="mt-3 text-lg font-bold">HCA REGISTRATION DETAILS</h2>
        </div>

        <div className="mb-5 flex gap-5">
          <div className="flex h-32 w-28 shrink-0 items-center justify-center border border-black">
            {profilePic ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profilePic} alt="Candidate profile" className="h-full w-full object-cover" />
            ) : (
              <span>Profile Photo</span>
            )}
          </div>
          <div className="grid flex-1 grid-cols-2 gap-2">
            <p><b>Candidate Name:</b> {[form?.firstName, form?.lastName, form?.surname].filter(Boolean).join(' ') || '—'}</p>
            <p><b>Mobile:</b> {formatValue(form?.mobileNumber)}</p>
            <p><b>Email:</b> {formatValue(form?.emailId)}</p>
            <p><b>Date of Birth:</b> {formatValue(form?.dateOfBirth)}</p>
          </div>
        </div>

        <h3 className="mb-2 border-b border-black pb-1 text-sm font-bold">REGISTRATION INFORMATION</h3>
        <div className="grid grid-cols-2 gap-x-5 gap-y-2">
          {printableFields.map(([key, value]) => (
            <div className="field-row border-b border-gray-300 pb-1" key={key}>
              <span className="font-semibold">{formatLabel(key)}: </span>
              <span className="break-words">{formatValue(value)}</span>
            </div>
          ))}
        </div>

        <div className="mt-6 border border-black p-4">
          <h3 className="mb-2 text-center font-bold">DECLARATION</h3>
          <p className="leading-5">
            I hereby declare that the information provided in this enrollment form is true and correct to the best of my knowledge. I understand that the information will be verified by Curate Health Services.
          </p>
        </div>

        <div className="signature-page mt-10">
          <h2 className="mb-10 text-center text-lg font-bold">CANDIDATE SIGNATURE & THUMB IMPRESSIONS</h2>
          <div className="grid grid-cols-2 gap-12">
            <div className="text-center">
              <div className="mb-3 h-32 border border-black" />
              <p className="font-semibold">LEFT THUMB IMPRESSION</p>
            </div>
            <div className="text-center">
              <div className="mb-3 h-32 border border-black" />
              <p className="font-semibold">RIGHT THUMB IMPRESSION</p>
            </div>
          </div>
          <div className="mt-16">
            <div className="w-64 border-b border-black" />
            <p className="mt-2 font-semibold">Candidate Signature</p>
          </div>
          <div className="mt-12">
            <div className="w-64 border-b border-black" />
            <p className="mt-2 font-semibold">Date & Place</p>
          </div>
        </div>
      </div>
    </>
  );
}
