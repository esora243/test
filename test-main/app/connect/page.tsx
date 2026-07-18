import { ContactPanel } from "./ContactPanel";
import { siteConfig } from "@/lib/site";

export default function ConnectPage() {
  return <div className="w-full max-w-lg mx-auto pb-24"><header className="bg-white border-b border-orange-100 px-4 py-5"><h1 className="text-2xl font-bold">サポート</h1><p className="text-sm text-gray-500 mt-1">機会・学校・サービスについて問い合わせる</p></header><div className="p-4"><ContactPanel contactEmail={siteConfig.contactEmail} /></div></div>;
}
