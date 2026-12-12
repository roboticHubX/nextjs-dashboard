import { fetchCustomersPages } from "@/app/lib/data";
import { getFlash } from "@/app/lib/flash";
import FlashToast from "@/app/ui/flash-toast";
import { CreateCustomer } from "@/app/ui/customers/buttons";
import Pagination from "@/app/ui/customers/pagination";
import Table from "@/app/ui/customers/table";
import { lusitana } from "@/app/ui/fonts";
import Search from "@/app/ui/search";
import { CustomersTableSkeleton } from "@/app/ui/skeletons";
import { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: 'Customers - SrokTech Dashboard',
};

export default async function Page(props: {
  searchParams?: Promise<{
    query?: string;
    page?: string;
  }>;
}) {
  const searchParams = await props.searchParams;
  const query = searchParams?.query || '';
  const currentPage = Number(searchParams?.page) || 1;
  const [totalPages, flash] = await Promise.all([
    fetchCustomersPages(query),
    getFlash(),
  ]);

  return (
    <div className="w-full">
      {flash && <FlashToast key={flash.id} flash={flash} />}
      <div className="flex w-full items-center justify-between">
        <h1 className={`${lusitana.className} text-2xl`}>Customers</h1>
      </div>
      <div className="mt-4 flex items-center justify-between gap-2 md:mt-8">
        <Search placeholder="Search customers..." />
        <CreateCustomer />
      </div>
       <Suspense key={query + currentPage} fallback={<CustomersTableSkeleton />}>
        <Table query={query} currentPage={currentPage} />
      </Suspense>
      <div className="mt-5 flex w-full justify-center">
        <Pagination totalPages={totalPages} />
      </div>
    </div>
  );
}
