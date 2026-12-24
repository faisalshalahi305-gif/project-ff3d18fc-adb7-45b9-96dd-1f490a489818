import { useState } from 'react';
import { ZoomIn, ZoomOut } from 'lucide-react';
import { bookPages } from '@/lib/book-pages';
import { arabic } from '@/lib/model';

export function BookPage({ page, ruleNumbers, eager = false }: { page: number; ruleNumbers: number[]; eager?: boolean }) {
  const [zoomed, setZoomed] = useState(false);
  const [failed, setFailed] = useState(false);
  const asset = bookPages[page];

  return <section className="panel book-review-page" aria-label={`صفحة ${arabic(page)} من كتاب التأسيس`}>
    <div className="book-review-page-heading"><div><h2>كتاب التأسيس · صفحة {arabic(page)}</h2><p>لقواعد المنصة: {ruleNumbers.map(arabic).join('، ')}</p></div><button className="secondary-button small" aria-pressed={zoomed} onClick={() => setZoomed(current => !current)}>{zoomed ? <ZoomOut size={17} /> : <ZoomIn size={17} />}{zoomed ? 'تصغير الصفحة' : 'تكبير الصفحة'}</button></div>
    {!asset || failed ? <p role="alert" className="error-notice">تعذر عرض صفحة الكتاب الأصلية. أعد تحميل الصفحة للمحاولة مجدداً.</p> : <div className={zoomed ? 'book-page-image expanded' : 'book-page-image'} tabIndex={0} role="region" aria-label={`صورة صفحة ${arabic(page)}؛ يمكن تمريرها بعد التكبير`}><img src={asset.url} width={asset.width} height={asset.height} alt={`صفحة ${arabic(page)} الأصلية من كتاب التأسيس، بالشرح والأمثلة والحلول`} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} onError={() => setFailed(true)} /></div>}
  </section>;
}
