import { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import defaultMetadata from "@/app/metadata";
import Loading from "@/components/Loading";
import MarkdownContent from "@/components/MarkdownMedia/MarkdownContent";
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

  const pageTitle = page.metaTitle || page.title;

  return {
    title: pageTitle,
    description: page.description,
    openGraph: {
      title: pageTitle,
      description: page.description ?? defaultMetadata.openGraph?.description,
      type: "article",
    },
  };
}

const MarkdownPageContent = async ({ params }: { params: Params }) => {
  const { slug } = await params;
  const page = await getMarkdownPage(slug);

  if (!page) {
    notFound();
  }

  return <MarkdownContent page={page} />;
};

export default async function Page({ params }: { params: Params }) {
  return (
    <Suspense fallback={<Loading />}>
      <MarkdownPageContent params={params} />
    </Suspense>
  );
}
