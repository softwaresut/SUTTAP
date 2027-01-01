import { Camera, Film } from 'lucide-react';
import { REAL_WORKBENCH_MEDIA } from './data';

export function RealProofSection() {
  const hasPhoto = Boolean(REAL_WORKBENCH_MEDIA.photoUrl.trim());
  const hasVideo = Boolean(REAL_WORKBENCH_MEDIA.videoUrl.trim());

  return (
    <section
      id="bancada-real"
      className="py-16 sm:py-20 bg-[#121419] text-[#F4F2ED] border-t border-white/[0.08]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#F4F2ED]">
              Peça real na mão, direto da nossa bancada em Goiânia.
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Sem filtro de estúdio: aqui mostramos o tamanho real da peça impressa em PETG na mão e
              o teste direto de leitura NFC no celular.
            </p>
          </div>
          <span className="text-xs text-zinc-500 shrink-0">
            Referência de porte: base M mede 11 cm
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Slot 1: 1 Foto Real da Bancada / Na Mão */}
          <figure className="lg:col-span-5 rounded-xl overflow-hidden bg-[#171A21] border border-white/[0.09] flex flex-col">
            <div className="relative aspect-[4/3] lg:flex-1 bg-[#0E0F12] flex items-center justify-center overflow-hidden">
              {hasPhoto ? (
                <img
                  src={REAL_WORKBENCH_MEDIA.photoUrl}
                  alt={REAL_WORKBENCH_MEDIA.photoTitle}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="p-8 text-center space-y-3 max-w-xs">
                  <div className="w-11 h-11 rounded-lg bg-white/[0.05] border border-white/10 flex items-center justify-center mx-auto text-zinc-300">
                    <Camera className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <p className="font-display text-sm font-semibold text-[#F4F2ED]">
                      Foto real da bancada (em breve)
                    </p>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      Espaço reservado para foto real da base impressa em PETG na mão, mostrando
                      escala de 11 cm e textura real.
                    </p>
                  </div>
                </div>
              )}
            </div>
            <figcaption className="p-5 border-t border-white/[0.08] space-y-1">
              <div className="font-display text-sm font-bold text-[#F4F2ED]">
                {REAL_WORKBENCH_MEDIA.photoTitle}
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                {REAL_WORKBENCH_MEDIA.photoCaption}
              </p>
            </figcaption>
          </figure>

          {/* Slot 2: 1 Vídeo Real do Celular Encostando na Peça */}
          <figure className="lg:col-span-7 rounded-xl overflow-hidden bg-[#171A21] border border-white/[0.09] flex flex-col">
            <div className="relative aspect-video bg-[#0E0F12] flex items-center justify-center overflow-hidden">
              {hasVideo ? (
                <video
                  src={REAL_WORKBENCH_MEDIA.videoUrl}
                  poster={REAL_WORKBENCH_MEDIA.videoPosterUrl || undefined}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="p-8 text-center space-y-3 max-w-sm">
                  <div className="w-11 h-11 rounded-lg bg-white/[0.05] border border-white/10 flex items-center justify-center mx-auto text-zinc-300">
                    <Film className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <p className="font-display text-sm font-semibold text-[#F4F2ED]">
                      Vídeo real de teste NFC (em breve)
                    </p>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      Espaço reservado para filmagem real da mão aproximando o celular na peça e
                      abrindo o Hub SUT Tap no navegador.
                    </p>
                  </div>
                </div>
              )}
            </div>
            <figcaption className="p-5 border-t border-white/[0.08] space-y-1">
              <div className="font-display text-sm font-bold text-[#F4F2ED]">
                {REAL_WORKBENCH_MEDIA.videoTitle}
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                {REAL_WORKBENCH_MEDIA.videoCaption}
              </p>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
