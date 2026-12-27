import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col gap-6 p-6">
      <h1 className="pt-4 text-center text-5xl font-extrabold">Voz do Remédio</h1>
      <Link
        href="/remedios"
        className="flex min-h-[100px] items-center justify-center rounded-3xl bg-green-600 px-4 text-center text-4xl font-extrabold text-white"
      >
        💊 MEUS REMÉDIOS DO DIA
      </Link>
      <Link
        href="/familiares"
        className="flex min-h-[100px] items-center justify-center rounded-3xl bg-blue-700 px-4 text-center text-4xl font-extrabold text-white"
      >
        👨👩👧 LIGAR PARA A FAMÍLIA
      </Link>
      <Link href="/familia" className="mt-auto text-center text-2xl underline">
        🔒 Área da Família
      </Link>
    </main>
  );
}
