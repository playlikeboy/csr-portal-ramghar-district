'use client';

import {useState} from 'react';
import {RiDownload2Line, RiQrCodeLine} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {Modal, ModalBody, ModalFooter, ModalHeader} from '@/components/base/modal/modal';
import {toast} from '@/components/base/toast/toast';
import {useLocale} from '@/lib/i18n/client';

const PRINT_SIZE = 1024;

/** A QR code that opens this page, to print on the board at the work site. */
export function QrButton({fileName}: {fileName: string}) {
  const isHi = useLocale() === 'hi';
  const [image, setImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const open = async () => {
    setIsLoading(true);
    try {
      const {default: QRCode} = await import('qrcode');
      const address = `${window.location.origin}${window.location.pathname}`;
      setImage(await QRCode.toDataURL(address, {width: PRINT_SIZE, margin: 2, errorCorrectionLevel: 'Q'}));
    } catch {
      toast.error(isHi ? 'QR कोड नहीं बन सका।' : 'The QR code could not be made.', {id: 'qr'});
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <Button variant="secondary" size="small" leadingIcon={RiQrCodeLine} isLoading={isLoading} disabled={isLoading} onClick={() => void open()}>
        {isHi ? 'QR कोड' : 'QR code'}
      </Button>
      {image ? (
        <Modal isOpen onOpenChange={(isOpen) => !isOpen && setImage(null)} size="sm">
          <ModalHeader title={isHi ? 'स्कैन करके यह कार्य देखें' : 'Scan to see this work'} description={isHi ? 'इसे कार्यस्थल के बोर्ड पर लगाएँ।' : 'Print it on the board at the site.'} />
          <ModalBody>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt={isHi ? `${fileName} का QR कोड` : `QR code for ${fileName}`} width={PRINT_SIZE} height={PRINT_SIZE} className="mx-auto h-auto w-full max-w-64" />
          </ModalBody>
          <ModalFooter>
            <a
              href={image}
              download={`${fileName}-qr.png`}
              className="inline-flex w-full items-center justify-center gap-2 bg-portal-active px-3 py-2 text-body-medium text-portal-navy-foreground outline-none hover:bg-portal-navy focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            >
              <RiDownload2Line className="size-4" aria-hidden="true" />
              {isHi ? 'डाउनलोड करें' : 'Download'}
            </a>
          </ModalFooter>
        </Modal>
      ) : null}
    </>
  );
}
