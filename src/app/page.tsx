import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, Camera, Gamepad2, GraduationCap, LogIn, Sparkles, Star } from "lucide-react";
import { YleLevelBadge } from "@/components/ui/badges";
import { BrandMark } from "@/components/ui/brand-mark";
import { ButtonLink, Panel } from "@/components/ui/sunny";
import { APP_NAME } from "@/lib/brand";
import { listClasses } from "@/lib/db/repository";
import styles from "./landing.module.css";

export const dynamic = "force-dynamic";

const description =
  "Học tiếng Anh Cambridge YLE cùng Miss Trang. Chọn lớp để ôn từ vựng, chơi trò chơi và luyện nói, hoặc đăng nhập vào cổng dành cho giáo viên.";

export const metadata: Metadata = {
  description,
  openGraph: {
    url: "./",
    title: `${APP_NAME} · Tiếng Anh Cambridge YLE`,
    description,
    type: "website",
    locale: "vi_VN",
  },
};

const classPhotos = [
  {
    file: "luyen-viet",
    caption: "Giờ luyện viết",
    alt: "Hai bạn nhỏ viết bài tiếng Anh bên bàn học.",
    frame: styles.galleryMint,
  },
  {
    file: "hoat-dong-nhom",
    caption: "Cùng nhau hoạt động",
    alt: "Các bạn ngồi thành vòng tròn trong một hoạt động nhóm.",
    frame: styles.galleryYellow,
  },
  {
    file: "lam-bai",
    caption: "Cùng làm bài tập",
    alt: "Hai bạn nhỏ tập trung làm bài bên màn hình từ vựng.",
    frame: styles.galleryBlue,
  },
];

export default function HomePage() {
  const classes = listClasses({ redactFinancials: true }).filter((classroom) => classroom.status === "active");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: APP_NAME,
    applicationCategory: "EducationalApplication",
    operatingSystem: "Web",
    inLanguage: "vi",
    description,
  };

  return (
    <div className={styles.landing}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <header className="border-b border-line bg-surface">
        <div className={styles.header}>
          <Link href="/" className="flex min-w-0 items-center gap-2.5 rounded-control sm:gap-3">
            <BrandMark size={44} />
            <span className="heading-display text-lg leading-tight font-bold sm:text-2xl">{APP_NAME}</span>
          </Link>
          <nav aria-label="Điều hướng chính" className="flex items-center gap-5 text-sm md:gap-8">
            <a href="#lop-hoc" className={styles.navLink}>Cổng học sinh</a>
            <a href="#album" className={styles.navLink}>Ảnh lớp học</a>
          </nav>
          <ButtonLink href="/login" tone="secondary" className="shrink-0">
            <LogIn className="hidden size-4 sm:block" aria-hidden="true" />
            Đăng nhập
          </ButtonLink>
        </div>
      </header>

      <main>
        <section className={styles.hero} aria-labelledby="landing-title">
          <div className={styles.heroCopy}>
            <p className={styles.curriculum}>
              <Star size={16} fill="currentColor" aria-hidden="true" />
              Tiếng Anh Cambridge YLE
            </p>
            <h1 id="landing-title" className={styles.title}>
              Học tiếng Anh<br />
              <span>cùng Miss Trang!</span>
            </h1>
            <p className={styles.intro}>
              Ôn từ vựng qua trò chơi, luyện nói và tích sao cùng các bạn. Bé chọn lớp để bắt đầu nhé!
            </p>
            <div className={styles.actions}>
              <ButtonLink href="#lop-hoc" play>
                <Gamepad2 size={22} aria-hidden="true" />
                Cổng học sinh
                <ArrowDown size={17} aria-hidden="true" />
              </ButtonLink>
              <ButtonLink href="/today" tone="secondary" play>
                <GraduationCap size={22} aria-hidden="true" />
                Cổng giáo viên
              </ButtonLink>
            </div>
          </div>

          <div className={styles.scrapbook}>
            <div className={styles.photoPaper} aria-hidden="true" />
            <figure className={styles.featurePhoto}>
              <Image
                src="/classroom/cung-nhau-hoc.webp"
                alt="Các bạn cùng học tiếng Anh quanh bàn với sách, bút màu và máy tính."
                fill
                priority
              />
            </figure>
            <span className={styles.tape} aria-hidden="true" />
            <figure className={styles.snapshot}>
              <div className={styles.snapshotImage}>
                <Image
                  src="/classroom/co-tro.webp"
                  alt="Miss Trang chụp ảnh cùng các bạn nhỏ."
                  fill
                />
              </div>
            </figure>
            <span className={styles.starSticker} aria-hidden="true">
              <Star fill="currentColor" strokeWidth={1.5} />
              <span className={styles.starFace} />
            </span>
            <Sparkles className={styles.sparkles} strokeWidth={1.8} aria-hidden="true" />
          </div>
        </section>

        <section className={styles.portal} aria-labelledby="lop-hoc">
          <div className={styles.sectionInner}>
            <div className={styles.portalIntro}>
              <span className={styles.portalIcon} aria-hidden="true">
                <Gamepad2 size={28} />
              </span>
              <h2 id="lop-hoc" tabIndex={-1} className={styles.sectionTitle}>Cổng học sinh</h2>
              <p className="vn-body text-ink-soft">
                Chọn lớp của bé, rồi chọn ảnh đại diện và nhập mã PIN để vào học.
              </p>
            </div>

            {classes.length ? (
              <ul className={styles.classList}>
                {classes.map((classroom) => (
                  <li key={classroom.id}>
                    <Link href={`/play/${classroom.slug}`} prefetch={false} className={`ss-tile ${styles.classLink}`}>
                      <div className="min-w-0">
                        <p className="heading-display text-xl leading-tight font-bold">{classroom.name}</p>
                        {classroom.scheduleText && (
                          <p className="mt-1 text-sm text-ink-muted">{classroom.scheduleText}</p>
                        )}
                      </div>
                      <div className={styles.classLevel}>
                        <YleLevelBadge level={classroom.yleLevel} />
                      </div>
                      <ArrowRight className="size-5 shrink-0 text-brand" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Panel className="self-center px-5 py-6">
                <p className="font-semibold">Hiện chưa có lớp nào đang mở.</p>
                <p className="mt-1 text-sm text-ink-muted">Bé nhắn cô để hỏi về lớp của mình nhé.</p>
              </Panel>
            )}
          </div>
        </section>

        <section className={styles.gallery} aria-labelledby="album">
          <div className={styles.galleryHeading}>
            <Camera size={28} aria-hidden="true" />
            <h2 id="album" tabIndex={-1} className={styles.sectionTitle}>Khoảnh khắc lớp học</h2>
          </div>
          <div className={styles.photoGrid}>
            {classPhotos.map(({ file, caption, alt, frame }) => (
              <figure key={file} className={`${styles.galleryPhoto} ${frame}`}>
                <div className={styles.galleryImage}>
                  <Image src={`/classroom/${file}.webp`} alt={alt} fill />
                </div>
                <figcaption className="heading-display text-xl font-semibold">{caption}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-surface">
        <div className={styles.footer}>
          <span className="inline-flex items-center gap-2.5">
            <BrandMark size={32} />
            <span className="heading-display text-lg font-bold">{APP_NAME}</span>
          </span>
          <span className="text-sm text-ink-muted">Pre A1 Starters · A1 Movers · A2 Flyers</span>
        </div>
      </footer>
    </div>
  );
}
