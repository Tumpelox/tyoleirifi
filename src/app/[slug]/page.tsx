import { Metadata } from "next";
import Link from "next/link";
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
      <MarkdownContent
        slug={page.slug}
        content={page.content}
        imageMeta={page.imageMeta}
        heroImage={page.image}
        heroAlt={page.imageAlt ?? page.title}
      />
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
