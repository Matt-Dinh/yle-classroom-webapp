"use client";

import { useState } from "react";
import { ArrowRight, Volume2 } from "lucide-react";
import { speakEnglishGb, YleLevelBadge } from "@/components/ui/badges";
import { Carousel } from "@/components/ui/carousel";
import { Button, ButtonLink } from "@/components/ui/sunny";
import { YLE_LEVEL_META, type YleLevel } from "@/lib/shields";
import styles from "./course-showcase.module.css";

const courses = [
  {
    level: "starters",
    description: "Bé nghe và chọn tranh, gọi tên con vật, rồi tập nói câu ngắn về những đồ vật quanh mình.",
    lessons: [
      { title: "Wild Animals", activity: "Nhìn tranh và nói xem bạn voi có thể làm gì.", word: "elephant", meaning: "con voi", example: "An elephant can swim." },
      { title: "At School", activity: "Đặt bút chì lên bàn và nói cho cô biết bút ở đâu.", word: "pencil", meaning: "bút chì", example: "My pencil is on the desk." },
    ],
  },
  {
    level: "movers",
    description: "Bé tập so sánh thời tiết, kể lại chuyện hôm qua và đọc gợi ý để đoán địa điểm trong thành phố.",
    lessons: [
      { title: "Weather & Seasons", activity: "Kể lại điều bé nhìn thấy sau cơn mưa hôm qua.", word: "rainbow", meaning: "cầu vồng", example: "We saw a rainbow after the rain." },
      { title: "Around Town", activity: "Mô tả một nơi để bạn cùng lớp đoán tên.", word: "library", meaning: "thư viện", example: "It’s a place where you can borrow books." },
    ],
  },
  {
    level: "flyers",
    description: "Bé đọc về không gian, giới thiệu hành tinh yêu thích và chia sẻ ước mơ nghề nghiệp bằng tiếng Anh.",
    lessons: [
      { title: "Space Explorer", activity: "Tưởng tượng chuyến đi vào vũ trụ và nói nơi bé sẽ đến.", word: "rocket", meaning: "tên lửa", example: "Our rocket will take us to the Moon." },
      { title: "Future Jobs", activity: "Nói về một nghề bé muốn thử và giải thích lý do.", word: "artist", meaning: "họa sĩ", example: "I might become an artist because I love painting." },
    ],
  },
] as const;

const lessons = courses.flatMap(({ level, lessons }) => lessons.map((lesson) => ({ ...lesson, level })));

function CourseArt({ level }: { level: YleLevel }) {
  return <span className={styles.art} aria-hidden="true" data-level={level} />;
}

function Lesson({ lesson }: { lesson: (typeof lessons)[number] }) {
  const { level, title, activity, word, meaning, example } = lesson;

  return (
    <article className={styles.book}>
      <div className={styles.leftPage}>
        <div className={styles.picture} data-word={word} aria-hidden="true" />
        <div>
          <p className="heading-display text-4xl font-bold" lang="en">{word}</p>
          <p className="text-ink-soft">{meaning}</p>
        </div>
        <Button tone="audio" className={styles.sound} aria-label={`Nghe từ ${word}`} onClick={() => speakEnglishGb(word)}>
          <Volume2 aria-hidden="true" size={20} />
        </Button>
      </div>
      <div className={styles.rightPage}>
        <YleLevelBadge level={level} />
        <h3 className="heading-display mt-3 text-3xl leading-tight font-bold sm:text-4xl" lang="en">{title}</h3>
        <p className="vn-body mt-1 text-ink-soft">{activity}</p>
        <p className="heading-display my-4 text-xl leading-snug font-semibold text-brand sm:text-2xl" lang="en">{example}</p>
        <Button tone="audio" onClick={() => speakEnglishGb(example)}>
          <Volume2 size={19} aria-hidden="true" /> Nghe câu mẫu
        </Button>
      </div>
    </article>
  );
}

export function CourseShowcase() {
  const [lessonIndex, setLessonIndex] = useState(0);
  const courseIndex = courses.findIndex((course) => course.level === lessons[lessonIndex].level);

  return (
    <div className={styles.showcase}>
      <Carousel
        id="khoa-hoc"
        title="Khóa học Cambridge YLE"
        data-reveal
        index={courseIndex}
        onChange={(index) => setLessonIndex(lessons.findIndex((lesson) => lesson.level === courses[index].level))}
        slides={courses.map(({ level, description }) => {
          const meta = YLE_LEVEL_META[level];
          return {
            label: meta.label,
            preview: (
              <span className={`${styles.card} ${styles.preview}`} data-level={level}>
                <CourseArt level={level} />
                <span className={styles.name}>{meta.label}</span>
                <span className="text-sm font-semibold">{meta.ageRange}</span>
              </span>
            ),
            content: (
              <article className={`${styles.card} ${styles.expanded}`} data-level={level}>
                <CourseArt level={level} />
                <div>
                  <p className="mb-2 text-sm font-bold">{meta.ageRange}</p>
                  <h3 className={styles.name}>{meta.label}</h3>
                  <p className="vn-body mt-2 text-ink-soft">{description}</p>
                </div>
                <ButtonLink href="#giao-trinh" tone="secondary">
                  Xem bài học <ArrowRight size={18} aria-hidden="true" />
                </ButtonLink>
              </article>
            ),
          };
        })}
      />
      <Carousel
        id="giao-trinh"
        title="Giáo trình theo chủ đề"
        data-reveal
        index={lessonIndex}
        onChange={setLessonIndex}
        slides={lessons.map((lesson) => ({
          label: `${YLE_LEVEL_META[lesson.level].short} – ${lesson.title}`,
          content: <Lesson lesson={lesson} />,
        }))}
      />
    </div>
  );
}
