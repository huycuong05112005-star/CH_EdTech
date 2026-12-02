// ==============================================================================
// CH EdTech — Classic Vietnamese Textbook Slicing Problems Modal (SGK Hình 11 - 12)
// Slicing, Cross-Section, Dissection, and Simson Volume Ratios
// ==============================================================================

import React, { useState } from 'react';
import {
  BookOpen,
  Sparkles,
  X,
  Calculator,
  ArrowRight,
  Box,
} from 'lucide-react';

export interface SlicingProblemPreset {
  id: string;
  grade: 'Lớp 11' | 'Lớp 12';
  title: string;
  category: 'Hình chóp tứ giác' | 'Tứ diện (Simson)' | 'Mặt phẳng xiên' | 'Mổ xẻ tách khối' | 'Lăng trụ' | 'Lập phương';
  polyhedronKey: 'pyramid' | 'tetrahedron' | 'cuboid' | 'prism';
  cuttingMode: 'parallel_base' | 'simson' | 'tilted';
  sliceHeightRatio: number;
  simsonRatios?: [number, number, number];
  tiltAngle?: number;
  splitSeparation: number;
  problemStatement: string;
  mathSolution: {
    planeEquation: string;
    crossSectionShape: string;
    formula: string;
    volumeRatio: string;
    pedagogicalInsight: string;
  };
}

export const CLASSIC_SLICING_PROBLEMS: SlicingProblemPreset[] = [
  {
    id: 'sgk11_midpoint_parallel',
    grade: 'Lớp 11',
    title: 'Thiết diện song song với mặt đáy qua trung điểm chiều cao',
    category: 'Hình chóp tứ giác',
    polyhedronKey: 'pyramid',
    cuttingMode: 'parallel_base',
    sliceHeightRatio: 0.5,
    splitSeparation: 0.35,
    problemStatement:
      'Cho hình chóp tứ giác đều S.ABCD có đáy là hình vuông cạnh a = 4, chiều cao h = 4.5. Mặt phẳng (α) đi qua trung điểm của chiều cao SO và song song với mặt phẳng đáy (ABCD). Xác định hình dạng thiết diện và tỉ số thể tích của hai khối đa diện được tạo thành.',
    mathSolution: {
      planeEquation: '(α) // (ABCD) ⇒ y = 2.25',
      crossSectionShape: 'Hình vuông M₁M₂M₃M₄ (cạnh a\' = 2.0)',
      formula: 'S_thiết diện = a\'² = (a/2)² = 4.00 đvdt | V₁/V = (1/2)³ = 1/8',
      volumeRatio: 'V(S.M₁M₂M₃M₄) / V(S.ABCD) = 1/8 = 0.125 | V_chóp cụt = 7/8 V',
      pedagogicalInsight:
        'Mặt phẳng song song với đáy cắt các mặt bên theo các đoạn thẳng song song với cạnh đáy, tạo nên đa giác thiết diện đồng dạng với đa giác đáy với tỉ số k = 1/2.',
    },
  },
  {
    id: 'sgk12_simson_tetrahedron',
    grade: 'Lớp 12',
    title: 'Định lý tỉ số thể tích Simson cho khối chóp tam giác',
    category: 'Tứ diện (Simson)',
    polyhedronKey: 'tetrahedron',
    cuttingMode: 'simson',
    sliceHeightRatio: 0.5,
    simsonRatios: [0.5, 0.67, 0.75],
    splitSeparation: 0.45,
    problemStatement:
      'Cho khối tứ diện S.ABC. Trên các cạnh SA, SB, SC lần lượt lấy các điểm M, N, P sao cho SM/SA = 1/2, SN/SB = 2/3, SP/SC = 3/4. Mặt phẳng (MNP) chia khối tứ diện thành hai phần. Tính tỉ số thể tích V(S.MNP) / V(S.ABC).',
    mathSolution: {
      planeEquation: 'Mặt phẳng (MNP) xác định bởi 3 điểm cắt trên 3 cạnh bên',
      crossSectionShape: 'Tam giác MNP trong không gian',
      formula: 'V(S.MNP) / V(S.ABC) = (SM/SA) · (SN/SB) · (SP/SC) = (1/2) · (2/3) · (3/4)',
      volumeRatio: 'V(S.MNP) / V(S.ABC) = 1/4 = 0.25 (Khối dưới chiếm 75% thể tích)',
      pedagogicalInsight:
        'Công thức Simson chỉ áp dụng duy nhất cho khối chóp tam giác (tứ diện). Đối với chóp tứ giác, học sinh cần chia nhỏ thành 2 khối chóp tam giác trước khi áp dụng tỉ số thể tích.',
    },
  },
  {
    id: 'sgk11_tilted_cross_section',
    grade: 'Lớp 11',
    title: 'Thiết diện mặt phẳng nghiêng góc θ = 30° qua tâm khối',
    category: 'Mặt phẳng xiên',
    polyhedronKey: 'pyramid',
    cuttingMode: 'tilted',
    sliceHeightRatio: 0.4,
    tiltAngle: 30,
    splitSeparation: 0.3,
    problemStatement:
      'Cho hình chóp tứ giác đều S.ABCD. Mặt phẳng (α) đi qua điểm trên trục cách đáy y = 1.8 và nghiêng một góc 30° so với mặt phẳng nằm ngang. Xác định chu vi, diện tích và hình dạng của thiết diện.',
    mathSolution: {
      planeEquation: 'n = (0, cos 30°, sin 30°) = (0, 0.866, 0.500), qua điểm P(0, 1.8, 0)',
      crossSectionShape: 'Tứ giác lồi nghiêng M₁M₂M₃M₄',
      formula: 'S_thiết diện = S_hình chiếu / cos(30°)',
      volumeRatio: 'V_trên / V_dưới ≈ 0.38 / 0.62',
      pedagogicalInsight:
        'Sử dụng công thức diện tích hình chiếu để kiểm chứng kết quả: S_hình chiếu = S_thiết diện · cos(φ).',
    },
  },
  {
    id: 'sgk_dissect_physical_split',
    grade: 'Lớp 12',
    title: 'Mổ xẻ và tách rời hai nửa khối đa diện trong không gian 3D',
    category: 'Mổ xẻ tách khối',
    polyhedronKey: 'pyramid',
    cuttingMode: 'parallel_base',
    sliceHeightRatio: 0.5,
    splitSeparation: 0.75,
    problemStatement:
      'Mô phỏng trực quan cơ cấu cưa cắt và phân tách khối chóp đều S.ABCD thành hai nửa: khối chóp đỉnh nhỏ và khối chóp cụt đáy. Quan sát nắp cắt đa giác bên trong cả hai khối.',
    mathSolution: {
      planeEquation: 'Vectơ tách rời: Δv = n · separation · 1.5',
      crossSectionShape: 'Nắp cắt vuông phẳng màu vàng hổ phách có viền vàng phản chiếu',
      formula: 'Khối chóp cụt V_cụt = (h/3) · (B₁ + B₂ + √(B₁B₂))',
      volumeRatio: 'V_chóp trên = 12.5% | V_chóp cụt dưới = 87.5%',
      pedagogicalInsight:
        'Giúp học sinh hình dung cấu trúc rỗng/đặc của hình học không gian, thấy rõ mặt cắt không chỉ là đường viền mà là một đa giác 2D nằm trọn vẹn trong không gian 3 chiều.',
    },
  },
  {
    id: 'sgk_prism_section',
    grade: 'Lớp 11',
    title: 'Thiết diện qua lăng trụ đứng tam giác ABC.A\'B\'C\'',
    category: 'Lăng trụ',
    polyhedronKey: 'prism',
    cuttingMode: 'tilted',
    sliceHeightRatio: 0.5,
    tiltAngle: 25,
    splitSeparation: 0.4,
    problemStatement:
      'Cho hình lăng trụ đứng ABC.A\'B\'C\'. Một mặt phẳng (α) cắt các cạnh bên AA\', BB\', CC\' lần lượt tại A₁, B₁, C₁. Xác định thiết diện và tính tỉ số thể tích của khối đa diện ABC.A₁B₁C₁ so với lăng trụ ban đầu.',
    mathSolution: {
      planeEquation: 'Mặt phẳng xiên góc θ = 25°',
      crossSectionShape: 'Tam giác nghiêng A₁B₁C₁',
      formula: 'V(ABC.A₁B₁C₁) / V(ABC.A\'B\'C\') = (AA₁ + BB₁ + CC₁) / (3 · AA\')',
      volumeRatio: 'V₁/V = 1/2 khi các điểm cắt là trung điểm',
      pedagogicalInsight:
        'Khối đa diện bị cắt ra từ hình lăng trụ có công thức tính thể tích đặc trưng bằng trung bình cộng chiều cao các cạnh bên nhân với diện tích đáy.',
    },
  },
  {
    id: 'sgk_cube_hexagonal_section',
    grade: 'Lớp 11',
    title: 'Thiết diện lục giác đều khi cắt khối lập phương',
    category: 'Lập phương',
    polyhedronKey: 'cuboid',
    cuttingMode: 'tilted',
    sliceHeightRatio: 0.5,
    tiltAngle: 45,
    splitSeparation: 0.5,
    problemStatement:
      'Cho khối lập phương ABCD.A\'B\'C\'D\'. Mặt phẳng (α) đi qua tâm khối và vuông góc với đường chéo AC\'. Chứng minh thiết diện tạo thành là hình lục giác đều và tính diện tích thiết diện.',
    mathSolution: {
      planeEquation: 'Mặt phẳng vuông góc trục chéo (1, 1, 1) đi qua tâm khối',
      crossSectionShape: 'Lục giác đều 6 đỉnh M₁M₂M₃M₄M₅M₆',
      formula: 'Cạnh lục giác = a√2 / 2 | S = (3√3 / 4) · a²',
      volumeRatio: 'Mặt phẳng đối xứng chia đôi thể tích: V₁ = V₂ = V / 2',
      pedagogicalInsight:
        'Bài toán kinh điển trong đề thi THPT Quốc Gia về thiết diện khối lập phương, rèn luyện tư duy đối xứng tâm trong không gian.',
    },
  },
];

export interface ClassicSlicingProblemsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyProblem: (preset: SlicingProblemPreset) => void;
}

export const ClassicSlicingProblemsModal: React.FC<ClassicSlicingProblemsModalProps> = ({
  isOpen,
  onClose,
  onApplyProblem,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedProblemId, setSelectedProblemId] = useState<string>(CLASSIC_SLICING_PROBLEMS[0].id);

  if (!isOpen) return null;

  const categories = [
    { id: 'all', label: 'Tất cả bài toán (6)' },
    { id: 'Hình chóp tứ giác', label: 'Hình chóp tứ giác' },
    { id: 'Tứ diện (Simson)', label: 'Tứ diện (Simson)' },
    { id: 'Mặt phẳng xiên', label: 'Xiên góc θ' },
    { id: 'Mổ xẻ tách khối', label: 'Mổ xẻ tách khối' },
    { id: 'Lăng trụ', label: 'Lăng trụ' },
    { id: 'Lập phương', label: 'Khối lập phương' },
  ];

  const filteredProblems =
    selectedCategory === 'all'
      ? CLASSIC_SLICING_PROBLEMS
      : CLASSIC_SLICING_PROBLEMS.filter((p) => p.category === selectedCategory);

  const activeProblem =
    CLASSIC_SLICING_PROBLEMS.find((p) => p.id === selectedProblemId) || CLASSIC_SLICING_PROBLEMS[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* 1. Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-amber-500/10 via-primary-500/10 to-indigo-500/10 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-primary-600 flex items-center justify-center text-white shadow-md">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center space-x-2">
                <span>Thư Viện Bài Toán Thiết Diện & Tỉ Số Thể Tích Chuẩn SGK</span>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 font-bold border border-amber-300 dark:border-amber-800">
                  CT Mới 11 - 12
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Mô phỏng 3D tương tác, tính toán chu vi, diện tích và tỉ số thể tích theo thời gian thực (1-Click)
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 2. Category Filter Pills */}
        <div className="px-6 py-2.5 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 flex items-center space-x-2 overflow-x-auto shrink-0 text-xs">
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCategory(c.id)}
              className={`px-3 py-1.5 rounded-xl font-semibold whitespace-nowrap transition-all ${
                selectedCategory === c.id
                  ? 'bg-amber-500 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 border border-slate-200 dark:border-slate-700'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* 3. Main Split Body: Left List & Right Detail */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-12 overflow-hidden divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-800">
          {/* Left Column: Problem Cards List */}
          <div className="md:col-span-5 p-4 space-y-2.5 overflow-y-auto max-h-[58vh]">
            {filteredProblems.map((p) => {
              const isSelected = p.id === activeProblem.id;
              return (
                <div
                  key={p.id}
                  onClick={() => setSelectedProblemId(p.id)}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-amber-50/80 dark:bg-amber-950/40 border-amber-400 dark:border-amber-700 shadow-xs'
                      : 'bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-primary-100 dark:bg-primary-950 text-primary-600 dark:text-primary-400 uppercase font-mono">
                      {p.grade} • {p.category}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400">
                      {p.cuttingMode === 'parallel_base' && 'Song song đáy'}
                      {p.cuttingMode === 'simson' && 'Simson 3 điểm'}
                      {p.cuttingMode === 'tilted' && 'Xiên góc θ'}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100 line-clamp-2">
                    {p.title}
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                    {p.problemStatement}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Right Column: Active Problem Deep Dive & Visual Math Preview */}
          <div className="md:col-span-7 p-5 space-y-4 overflow-y-auto max-h-[58vh] bg-slate-50/50 dark:bg-slate-900/50 text-xs">
            {/* Top metadata badge */}
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                {activeProblem.grade} • {activeProblem.category}
              </span>
              <span className="text-xs text-slate-500 font-mono">
                Khối: {activeProblem.polyhedronKey.toUpperCase()}
              </span>
            </div>

            {/* Problem Statement Card */}
            <div className="p-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs space-y-2">
              <div className="font-bold text-slate-800 dark:text-slate-100 flex items-center space-x-1.5 text-xs">
                <Box className="w-3.5 h-3.5 text-amber-500" />
                <span>Đề Bài Toán Học:</span>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-serif italic">
                "{activeProblem.problemStatement}"
              </p>
            </div>

            {/* CAS Mathematical Derivations & Solution Specs */}
            <div className="p-3.5 rounded-xl bg-gradient-to-br from-indigo-50/70 to-purple-50/70 dark:from-indigo-950/40 dark:to-purple-950/40 border border-indigo-200/80 dark:border-indigo-800/50 space-y-2.5">
              <div className="font-bold text-indigo-900 dark:text-indigo-200 flex items-center space-x-1.5 text-xs">
                <Calculator className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>Phân Tích Toán Học & Kết Quả Tính Toán CAS:</span>
              </div>

              <div className="space-y-1.5 font-mono text-[11px]">
                <div className="flex justify-between p-1.5 rounded-lg bg-white/80 dark:bg-slate-800/80 border border-indigo-100 dark:border-indigo-900">
                  <span className="text-slate-500">Mặt phẳng cắt:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{activeProblem.mathSolution.planeEquation}</span>
                </div>
                <div className="flex justify-between p-1.5 rounded-lg bg-white/80 dark:bg-slate-800/80 border border-indigo-100 dark:border-indigo-900">
                  <span className="text-slate-500">Hình dạng thiết diện:</span>
                  <span className="font-bold text-amber-600 dark:text-amber-400">{activeProblem.mathSolution.crossSectionShape}</span>
                </div>
                <div className="flex justify-between p-1.5 rounded-lg bg-white/80 dark:bg-slate-800/80 border border-indigo-100 dark:border-indigo-900">
                  <span className="text-slate-500">Công thức diện tích / tỉ số:</span>
                  <span className="font-bold text-primary-600 dark:text-primary-400">{activeProblem.mathSolution.formula}</span>
                </div>
                <div className="flex justify-between p-1.5 rounded-lg bg-white/80 dark:bg-slate-800/80 border border-indigo-100 dark:border-indigo-900">
                  <span className="text-slate-500">Tỉ số phân chia thể tích:</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">{activeProblem.mathSolution.volumeRatio}</span>
                </div>
              </div>

              <div className="p-2 rounded-lg bg-indigo-100/60 dark:bg-indigo-900/30 text-[11px] text-indigo-800 dark:text-indigo-200 leading-snug">
                <strong>Nhận xét sư phạm:</strong> {activeProblem.mathSolution.pedagogicalInsight}
              </div>
            </div>

            {/* Apply Button */}
            <button
              onClick={() => {
                onApplyProblem(activeProblem);
                onClose();
              }}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-primary-600 hover:from-amber-600 hover:to-primary-700 text-white font-bold text-xs flex items-center justify-center space-x-2 shadow-lg transition-all hover:scale-[1.01]"
            >
              <Sparkles className="w-4 h-4" />
              <span>Áp Dụng Vào Không Gian 3D Ngay (1-Click)</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </button>
          </div>
        </div>

        {/* 4. Footer */}
        <div className="px-6 py-2.5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 shrink-0">
          <span>Chuẩn chương trình SGK Hình học 11 - 12 Việt Nam</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 font-semibold text-slate-700 dark:text-slate-200 transition-colors"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
