import type { Ref } from 'react'

import './publish-celebration.css'

/**
 * O gato leitor do BookMatch, com o livro que ele abre ao comemorar.
 *
 * Os estados vêm de classes no `<svg>`: `is-open` (livro aberto na frente do
 * rosto), `is-happy` (olhos sorrindo), `is-spark` (brilhinhos) e `is-blink`
 * (piscada). As cores são da ilustração, iguais às de `public/illustrations`.
 */
export function ReadingCat({ ref }: { ref?: Ref<SVGSVGElement> }) {
  return (
    <svg
      ref={ref}
      className="reading-cat block size-full overflow-visible"
      viewBox="330 330 690 690"
      aria-hidden="true"
    >
      <path
        d="M350,830 C352,720 382,620 430,560 C468,515 518,482 568,466 C640,440 722,446 782,470 C850,500 922,570 960,650 C984,710 994,770 995,815 C930,872 820,906 700,912 C560,916 432,882 350,830 Z"
        fill="#fdcc69"
      />
      <g>
        <path d="M372,345 L568,466 L505,480 L430,560 Z" fill="#fdcc69" />
        <path
          d="M372,345 L568,466"
          stroke="#000"
          strokeWidth="15"
          strokeLinecap="round"
        />
        <path
          d="M372,345 L505,480 C450,530 410,585 386,640 C356,545 350,435 372,345 Z"
          fill="#fc8a83"
          stroke="#000"
          strokeWidth="15"
          strokeLinejoin="round"
        />
      </g>
      <g>
        <path d="M915,345 C948,425 968,535 962,650 L890,680 L762,505 Z" fill="#fdcc69" />
        <path
          d="M915,345 C948,425 968,535 962,650"
          fill="none"
          stroke="#000"
          strokeWidth="15"
          strokeLinecap="round"
        />
        <path
          d="M915,345 L762,505 C812,560 860,620 890,680 C905,560 915,450 915,345 Z"
          fill="#fc8a83"
          stroke="#000"
          strokeWidth="15"
          strokeLinejoin="round"
        />
      </g>
      <path
        d="M350,830 C352,720 382,620 430,560 C468,515 518,482 568,466 C640,440 722,446 782,470"
        fill="none"
        stroke="#000"
        strokeWidth="15"
        strokeLinecap="round"
      />
      <path
        d="M962,650 C984,710 994,770 995,815"
        fill="none"
        stroke="#000"
        strokeWidth="15"
        strokeLinecap="round"
      />
      <g className="cat-eyes-open">
        <rect x="491" y="652" width="26" height="72" rx="13" fill="#000" />
        <rect x="670" y="652" width="26" height="72" rx="13" fill="#000" />
      </g>
      <g className="cat-eyes-happy">
        <path
          d="M478,700 Q505,722 532,700"
          fill="none"
          stroke="#000"
          strokeWidth="15"
          strokeLinecap="round"
        />
        <path
          d="M656,700 Q683,722 710,700"
          fill="none"
          stroke="#000"
          strokeWidth="15"
          strokeLinecap="round"
        />
      </g>
      <g fill="none" stroke="#1a9ad0" strokeWidth="11">
        <circle cx="470" cy="690" r="92" />
        <circle cx="722" cy="694" r="92" />
        <path d="M562,690 Q596,670 630,692" strokeLinecap="round" />
      </g>
      <g className="cat-sparks" stroke="#000" strokeWidth="12" strokeLinecap="round">
        <path d="M372,730 L332,708" />
        <path d="M366,780 L324,782" />
        <path d="M748,735 L788,712" />
        <path d="M752,785 L794,788" />
      </g>
      <g className="cat-book">
        <g className="cat-cover">
          <path
            d="M398,726 L546,768 L543,972 L390,915 Z"
            fill="#021638"
            stroke="#000"
            strokeWidth="16"
            strokeLinejoin="round"
          />
        </g>
        <g>
          <path
            d="M570,770 L722,736 L726,920 L566,975 Z"
            fill="#021638"
            stroke="#000"
            strokeWidth="16"
            strokeLinejoin="round"
          />
          <path
            d="M608,822 L696,802"
            stroke="#edeeee"
            strokeWidth="14"
            strokeLinecap="round"
          />
        </g>
      </g>
    </svg>
  )
}
