import { topics, type Topic } from "../../data/topics";


export function articlePath(topicId: string, hash?: string) {
  return `/artigos/${topicId}${hash ? `#${hash}` : ""}`;
}

export function findTopic(topicId: string | undefined): Topic | undefined {
  return topics.find((topic) => topic.id === topicId);
}


export function getAdjacentTopics(topicId: string) {
  const index = topics.findIndex((topic) => topic.id === topicId);

  return {
    previous: index > 0 ? topics[index - 1] : undefined,
    next: index >= 0 && index < topics.length - 1 ? topics[index + 1] : undefined,
  };
}


export function getTopicNumber(topicId: string) {
  const index = topics.findIndex((topic) => topic.id === topicId);
  return String(index + 1).padStart(2, "0");
}


export function getExcerpt(topic: Topic, maxLength = 170) {
  const text = topic.summary.trim();
  const firstSentence = text.match(/^.+?[.!?](?=\s|$)/)?.[0] ?? text;

  if (firstSentence.length <= maxLength) return firstSentence;

  const cut = firstSentence.slice(0, maxLength);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > 0 ? lastSpace : maxLength).trimEnd()}…`;
}

function countWords(text: string) {
  return text.split(/\s+/).filter(Boolean).length;
}


export function getReadingMinutes(topic: Topic) {
  const words =
    countWords(topic.title) +
    countWords(topic.summary) +
    countWords(topic.note ?? "") +
    topic.content.reduce(
      (total, section) =>
        total +
        countWords(section.heading) +
        (section.paragraphs ?? []).reduce((sum, p) => sum + countWords(p), 0) +
        (section.points ?? []).reduce((sum, p) => sum + countWords(p), 0),
      0
    );

  return Math.max(1, Math.round(words / 200));
}


export function normalizeText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}
