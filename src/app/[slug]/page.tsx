import { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Markdown from "react-markdown";
import defaultMetadata from "@/app/metadata";
import Loading from "@/components/Loading";
import {
  getMarkdownPage,
  getMarkdownPageSlugs,
} from "@/services/markdownPages";

type Params = Promise<{ slug: string }>;

export async function generateStaticParams() {
  const slugs = await getMarkdownPageSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata | null> {
  const { slug } = await params;
  const page = await getMarkdownPage(slug);

  if (!page) {
    return null;
  }

  return {
    title: page.metaTitle,
    description: page.description,
    openGraph: {
      ...defaultMetadata.openGraph,
      title: page.metaTitle,
      description: page.description ?? defaultMetadata.openGraph?.description,
    },
  };
}

const MarkdownPageContent = async ({ params }: { params: Params }) => {
  const { slug } = await params;
  const page = await getMarkdownPage(slug);

  if (!page) {
    notFound();
  }

  return (
    <>
      <h1 className="text-2xl font-bold mb-4">{page.title}</h1>
      {page.buttonUrl && (
        <Link
          href={page.buttonUrl}
          className="bg-tumma text-white rounded-sm w-fit px-4 py-2"
        >
          {page.buttonLabel ?? "Lataa tiedosto"}
        </Link>
      )}
      <div className="prose dark:text-secondary dark:prose-headings:text-secondary dark:prose-strong:text-secondary dark:prose-a:text-secondary">
        <Markdown>{page.content}</Markdown>
      </div>
    </>
  );
};

export default async function Page({ params }: { params: Params }) {
  return (
    <Suspense fallback={<Loading />}>
      <MarkdownPageContent params={params} />
    </Suspense>
  );
}
