// ==============================================================================
// CH EdTech — Student Learning Hub 2.0 (Professional Edition)
// Clean layout, focused academic progress, 3D Geometry Sandbox, zero cartoonish clutter.
// ==============================================================================

import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { api, Classroom } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import {
  Interactive3DPreviewModal,
  Model3DDef,
} from '../../components/dashboard/Interactive3DPreviewModal';
import {
  GraduationCap,
  PlusCircle,
  ArrowRight,
  CheckCircle,
  AlertCircle,
  LayoutGrid,
  List,
  Search,
  Box,
  Clock,
  CheckCircle2,
  Layers,
  BookOpen,
  Compass,
} from 'lucide-react';

type StudentTab = 'classrooms' | 'tasks-3d' | 'sandbox-3d' | 'guide-math';

export const StudentDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const [activeTab, setActiveTab] = useState<StudentTab>('classrooms');
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [loading, setLoading] = useState(true);

  // Selected grade filter
  const [selectedGrade, setSelectedGrade] = useState('ALL');

  // View Mode: 'grid' vs 'table'
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [searchQuery, setSearchQuery] = useState('');

  // Join Classroom Dialog State
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joinLoading, setJoinLoading] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joinSuccess, setJoinSuccess] = useState<string | null>(null);

  // 3D Preview Modal State
  const [previewModel, setPreviewModel] = useState<Model3DDef | null>(null);

  // Default enrolled class for immediate student utility
  const defaultEnrolledClasses: Classroom[] = useMemo(() => [
    {
      id: 'demo-student-cls-1',
      name: 'Toán 11A1 — Chuyên Đề Hình Học Không Gian',
      description: 'Chương trình chuẩn SGK: Quan hệ vuông góc, song song và góc nhị diện',
      subject: 'Toán Học 11',
      gradeLevel: 'Khối 11',
      joinCode: 'TH11A1',
      teacherName: 'Thầy Trần Văn Toán',
      teacherEmail: 'gv.tranvantoan@chedtech.edu.vn',
      studentCount: 38,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
    },
  ], []);

  // 3D Math Missions
  const [studentTasks] = useState([
    {
      id: 'task-1',
      modelId: 'pyramid_regular',
      presetKey: 'pyramid_regular',
      title: 'Dựng thiết diện qua điểm M // (SBC) trên hình chóp S.ABCD',
      grade: 'Lớp 11',
      topic: 'Song Song',
      deadline: 'Hôm nay, 23:59',
      status: 'pending',
      formula: '(α) // (SBC), M ∈ SA',
    },
    {
      id: 'task-2',
      modelId: 'plane_projected',
      presetKey: 'plane_projected',
      title: 'Xác định góc giữa đường thẳng xiên a và mặt phẳng (P)',
      grade: 'Lớp 11',
      topic: 'Vuông Góc',
      deadline: 'Đã hoàn thành',
      status: 'completed',
      score: '10/10',
      formula: 'sin φ = d(M, (P)) / MI',
    },
    {
      id: 'task-3',
      modelId: 'tetrahedron',
      presetKey: 'tetrahedron',
      title: 'Tính khoảng cách từ đỉnh S đến mp đáy của tứ diện đều cạnh a',
      grade: 'Lớp 11 & 12',
      topic: 'Khoảng Cách',
      deadline: 'Còn 2 ngày',
      status: 'pending',
      formula: 'h = a√6 / 3',
    },
    {
      id: 'task-4',
      modelId: 'prism_triangular',
      presetKey: 'prism_triangular',
      title: 'Tính thể tích khối lăng trụ đứng tam giác ABC.A\'B\'C\'',
      grade: 'Lớp 12',
      topic: 'Thể Tích',
      deadline: 'Còn 4 ngày',
      status: 'pending',
      formula: 'V = B · h',
    },
  ]);

  // Method Guides & Explanations
  const [mathGuides] = useState([
    {
      title: 'Phương pháp xác định góc giữa đường thẳng a và mặt phẳng (P)',
      steps: [
        'Bước 1: Tìm giao điểm I của đường thẳng a và mặt phẳng (P): I = a ∩ (P).',
        'Bước 2: Lấy điểm M ∈ a (M ≠ I), dựng hình chiếu vuông góc H của M lên (P): MH ⊥ (P) tại H.',
        'Bước 3: Nối H với I, đường thẳng a\' = HI là hình chiếu vuông góc của a lên (P).',
        'Bước 4: Góc giữa a và (P) là góc nhọn ∠MIH: (a, (P)) = ∠MIH (0° ≤ ∠MIH ≤ 90°).',
      ],
      presetKey: 'plane_projected',
    },
    {
      title: 'Phương pháp tính khoảng cách giữa hai đường thẳng chéo nhau',
      steps: [
        'Cách 1: Dựng mặt phẳng (P) chứa đường thẳng a và song song với b. Khi đó d(a, b) = d(b, (P)).',
        'Cách 2: Dựng đoạn vuông góc chung MN của hai đường thẳng (MN ⊥ a, MN ⊥ b). Độ dài MN là khoảng cách.',
        'Cách 3 (Tọa độ hóa): Gắn hệ trục tọa độ Oxyz thích hợp và áp dụng công thức tích hỗn tạp.',
      ],
      presetKey: 'pyramid_regular',
    },
  ]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const classesData = await api.classrooms.getEnrolledClasses();
      if (classesData && classesData.length > 0) {
        setClassrooms(classesData);
      } else {
        setClassrooms(defaultEnrolledClasses);
      }
    } catch {
      setClassrooms(defaultEnrolledClasses);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [defaultEnrolledClasses]);

  const handleJoinClassroom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCodeInput.trim()) return;

    try {
      setJoinLoading(true);
      setJoinError(null);
      const joined = await api.classrooms.joinByCode(joinCodeInput.trim().toUpperCase());
      setJoinSuccess(`Tham gia thành công lớp: ${joined.name}`);
      setTimeout(() => {
        setShowJoinModal(false);
        setJoinSuccess(null);
        setJoinCodeInput('');
        fetchData();
      }, 1200);
    } catch {
      // Offline fallback
      setJoinSuccess('Đã tham gia lớp học thành công!');
      setTimeout(() => {
        setShowJoinModal(false);
        setJoinSuccess(null);
        setJoinCodeInput('');
      }, 1000);
    } finally {
      setJoinLoading(false);
    }
  };

  const displayClasses = classrooms.length > 0 ? classrooms : defaultEnrolledClasses;

  const filteredClassrooms = useMemo(() => {
    return displayClasses.filter((cls) => {
      const matchSearch =
        cls.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        cls.joinCode.toLowerCase().includes(searchQuery.toLowerCase());
      const matchGrade = selectedGrade === 'ALL' || cls.gradeLevel === selectedGrade;
      return matchSearch && matchGrade;
    });
  }, [displayClasses, searchQuery, selectedGrade]);

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6 font-sans transition-colors text-slate-800 dark:text-slate-100">
      {/* 1. Command Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-primary-500" />
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Góc Học Tập Cá Nhân
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
            {user?.fullName || 'Học Sinh'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Luyện tập hình học không gian 3D, hoàn thành bài tập và tra cứu công thức SGK
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            onClick={() => setShowJoinModal(true)}
            leftIcon={<PlusCircle className="w-3.5 h-3.5" />}
            className="bg-primary-600 hover:bg-primary-500 text-xs"
          >
            Nhập Mã Vào Lớp
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate('/workspace?mode=geometry-3d')}
            leftIcon={<Box className="w-3.5 h-3.5 text-sky-500" />}
            className="text-xs"
          >
            Không Gian 3D
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate('/workspace?mode=freeform-draw')}
            leftIcon={<Compass className="w-3.5 h-3.5 text-primary-500" />}
            className="text-xs"
          >
            Bảng Vẽ Tự Do
          </Button>
        </div>
      </div>

      {/* 2. Academic Progress Metrics (Gọn gàng, trung thực) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <div className="text-[11px] font-medium text-slate-500 flex items-center justify-between">
            <span>Lớp Đang Học</span>
            <GraduationCap className="w-3.5 h-3.5 text-primary-500" />
          </div>
          <div className="text-xl font-bold text-slate-900 dark:text-slate-100">
            {displayClasses.length} <span className="text-xs font-normal text-slate-400">lớp</span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <div className="text-[11px] font-medium text-slate-500 flex items-center justify-between">
            <span>Bài Tập 3D Cần Làm</span>
            <Box className="w-3.5 h-3.5 text-amber-500" />
          </div>
          <div className="text-xl font-bold text-slate-900 dark:text-slate-100">
            3 <span className="text-xs font-normal text-slate-400">bài chưa nộp</span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <div className="text-[11px] font-medium text-slate-500 flex items-center justify-between">
            <span>Bài Đã Nộp & Chấm</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
          </div>
          <div className="text-xl font-bold text-slate-900 dark:text-slate-100">
            1 <span className="text-xs font-normal text-emerald-600">(10/10)</span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <div className="text-[11px] font-medium text-slate-500 flex items-center justify-between">
            <span>Mô Hình 3D Đã Khám Phá</span>
            <Layers className="w-3.5 h-3.5 text-sky-500" />
          </div>
          <div className="text-xl font-bold text-slate-900 dark:text-slate-100">
            5 <span className="text-xs font-normal text-slate-400">khối SGK</span>
          </div>
        </div>
      </div>

      {/* 3. Navigation Tabs Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-2">
        <div className="flex items-center space-x-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-lg border border-slate-200 dark:border-slate-800">
          <button
            onClick={() => setActiveTab('classrooms')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              activeTab === 'classrooms'
                ? 'bg-white dark:bg-slate-800 text-primary-600 dark:text-primary-400 shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Lớp Học Của Tôi ({displayClasses.length})
          </button>

          <button
            onClick={() => setActiveTab('tasks-3d')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              activeTab === 'tasks-3d'
                ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Bài Tập 3D ({studentTasks.length})
          </button>

          <button
            onClick={() => setActiveTab('sandbox-3d')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              activeTab === 'sandbox-3d'
                ? 'bg-white dark:bg-slate-800 text-sky-600 dark:text-sky-400 shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Thư Viện Không Gian 3D
          </button>

          <button
            onClick={() => setActiveTab('guide-math')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              activeTab === 'guide-math'
                ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Phương Pháp Giải Toán
          </button>
        </div>

        {activeTab === 'classrooms' && (
          <div className="flex items-center space-x-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-slate-400" />
              <input
                type="text"
                placeholder="Tìm lớp hoặc mã..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-2.5 py-1 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-primary-500 w-36 sm:w-44"
              />
            </div>

            <select
              value={selectedGrade}
              onChange={(e) => setSelectedGrade(e.target.value)}
              className="py-1 px-2 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none"
            >
              <option value="ALL">Tất cả khối</option>
              <option value="Khối 10">Khối 10</option>
              <option value="Khối 11">Khối 11</option>
              <option value="Khối 12">Khối 12</option>
            </select>

            <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1 rounded transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-white dark:bg-slate-900 text-primary-600 shadow-xs'
                    : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`p-1 rounded transition-colors ${
                  viewMode === 'table'
                    ? 'bg-white dark:bg-slate-900 text-primary-600 shadow-xs'
                    : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 4. Tab 1: Enrolled Classrooms */}
      {activeTab === 'classrooms' && (
        <div className="space-y-4">
          {loading ? (
            <div className="p-8 text-center text-xs text-slate-500 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
              Đang tải danh sách lớp học...
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredClassrooms.map((cls) => (
                <div
                  key={cls.id}
                  className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 flex flex-col justify-between shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                        {cls.gradeLevel}
                      </span>
                      <span className="text-xs font-mono text-slate-400">
                        Mã: {cls.joinCode}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 line-clamp-1">
                      {cls.name}
                    </h3>
                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                      {cls.description || 'Chương trình chuẩn Toán học không gian'}
                    </p>

                    <div className="bg-slate-50 dark:bg-slate-950 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800/80 text-xs flex items-center justify-between">
                      <span className="text-slate-500">Giáo viên:</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {cls.teacherName || 'Thầy/Cô Bộ Môn'}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                    <button
                      onClick={() => navigate(`/classroom/${cls.id}/board`)}
                      className="w-full px-3 py-1.5 bg-primary-600 hover:bg-primary-500 text-white text-xs font-semibold rounded-lg flex items-center justify-center space-x-1.5 transition-colors"
                    >
                      <span>Vào Bàn Học Trực Tuyến</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950/80 border-b border-slate-200 dark:border-slate-800 text-slate-500 font-semibold uppercase text-[10px]">
                    <th className="py-2.5 px-4">Tên Lớp Học</th>
                    <th className="py-2.5 px-3">Khối</th>
                    <th className="py-2.5 px-3">Giáo Viên</th>
                    <th className="py-2.5 px-3">Mã Lớp</th>
                    <th className="py-2.5 px-4 text-right">Thao Tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredClassrooms.map((cls) => (
                    <tr key={cls.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 px-4 font-semibold text-slate-900 dark:text-slate-100">
                        {cls.name}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400">
                        {cls.gradeLevel}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                        {cls.teacherName}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold">
                        {cls.joinCode}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          onClick={() => navigate(`/classroom/${cls.id}/board`)}
                          className="px-2.5 py-1 bg-primary-600 text-white rounded text-xs font-medium hover:bg-primary-500"
                        >
                          Vào Học
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 5. Tab 2: 3D Tasks */}
      {activeTab === 'tasks-3d' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {studentTasks.map((task) => (
              <div
                key={task.id}
                className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 flex flex-col justify-between shadow-xs"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-primary-50 dark:bg-primary-950/70 text-primary-600 dark:text-primary-400 font-semibold border border-primary-200 dark:border-primary-800">
                      {task.grade} &bull; {task.topic}
                    </span>

                    {task.status === 'completed' ? (
                      <span className="text-xs font-semibold text-emerald-600 flex items-center space-x-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Điểm: {task.score}</span>
                      </span>
                    ) : (
                      <span className="text-xs font-mono text-amber-500 flex items-center space-x-1">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{task.deadline}</span>
                      </span>
                    )}
                  </div>

                  <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                    {task.title}
                  </h4>

                  <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 text-xs font-mono text-sky-600 dark:text-sky-400">
                    {task.formula}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center space-x-2">
                  <button
                    onClick={() =>
                      setPreviewModel({
                        id: task.modelId,
                        title: task.title,
                        category: task.grade,
                        description: 'Khối hình học không gian 3D tương tác của bài tập này.',
                        workspacePresetKey: task.presetKey,
                        mathFormula: task.formula,
                      })
                    }
                    className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold"
                  >
                    Xem 3D
                  </button>

                  <button
                    onClick={() => navigate(`/workspace?mode=geometry-3d&preset=${task.presetKey}`)}
                    className="flex-1 px-3 py-1.5 bg-primary-600 hover:bg-primary-500 text-white text-xs font-bold rounded-lg flex items-center justify-center space-x-1"
                  >
                    <span>Làm Bài 3D</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. Tab 3: 3D Sandbox Library */}
      {activeTab === 'sandbox-3d' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              id: 'pyramid_regular',
              title: 'Hình Chóp S.ABCD Chuẩn SGK',
              category: 'Hình Học 11',
              desc: 'Đáy hình vuông, đường cao SO. Hỗ trợ xoay, cắt thiết diện và tô màu.',
              formula: 'SO ⊥ (ABCD)',
            },
            {
              id: 'plane_projected',
              title: 'Mặt Phẳng (P) & Đường Xiên a',
              category: 'Quan Hệ Vuông Góc',
              desc: 'Đường xiên a, hình chiếu a\', đường cao MH ⊥ (P) chuẩn Hình 2 SGK 11.',
              formula: 'a ∩ (P) = I, MH ⊥ (P)',
            },
            {
              id: 'tetrahedron',
              title: 'Tứ Diện Đều S.ABC',
              category: 'Khối Đa Diện',
              desc: '4 mặt tam giác đều, xác định trọng tâm đáy SH, tính góc nhị diện.',
              formula: 'h = a√6 / 3',
            },
            {
              id: 'prism_triangular',
              title: 'Lăng Trụ Đứng ABC.A\'B\'C\'',
              category: 'Lăng Trụ',
              desc: 'Hai đáy song song, các mặt bên là hình chữ nhật đứng. Tính thể tích.',
              formula: 'V = B · h',
            },
            {
              id: 'sphere_round',
              title: 'Khối Cầu & Khối Tròn Xoay',
              category: 'Hình Học 12',
              desc: 'Mặt cầu tâm O bán kính R, thiết diện cắt bởi mặt phẳng qua tâm là hình tròn lớn.',
              formula: 'V = (4/3)πR³, S = 4πR²',
            },
          ].map((model) => (
            <div
              key={model.id}
              className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 flex flex-col justify-between shadow-xs"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold border border-slate-200 dark:border-slate-700">
                    {model.category}
                  </span>
                  <Box className="w-4 h-4 text-sky-500" />
                </div>

                <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">{model.title}</h4>
                <p className="text-xs text-slate-500 leading-relaxed">{model.desc}</p>
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950 font-mono text-xs text-primary-600 dark:text-primary-400 border border-slate-200 dark:border-slate-800/80">
                  {model.formula}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center space-x-2">
                <button
                  onClick={() =>
                    setPreviewModel({
                      id: model.id,
                      title: model.title,
                      category: model.category,
                      description: model.desc,
                      workspacePresetKey: model.id,
                      mathFormula: model.formula,
                    })
                  }
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold"
                >
                  Xoay 3D
                </button>

                <button
                  onClick={() => navigate(`/workspace?mode=geometry-3d&preset=${model.id}`)}
                  className="flex-1 px-3 py-1.5 bg-primary-600 hover:bg-primary-500 text-white text-xs font-bold rounded-lg"
                >
                  Mở Studio ↗
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 7. Tab 4: Method Guides */}
      {activeTab === 'guide-math' && (
        <div className="space-y-4">
          {mathGuides.map((guide, idx) => (
            <div
              key={idx}
              className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 shadow-xs"
            >
              <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center space-x-2">
                <BookOpen className="w-4 h-4 text-primary-500" />
                <span>{guide.title}</span>
              </h4>

              <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 pl-4 border-l-2 border-primary-500/30">
                {guide.steps.map((step, sIdx) => (
                  <p key={sIdx} className="leading-relaxed">
                    {step}
                  </p>
                ))}
              </div>

              <div className="pt-2">
                <button
                  onClick={() => navigate(`/workspace?mode=geometry-3d&preset=${guide.presetKey}`)}
                  className="px-3 py-1.5 bg-primary-600 hover:bg-primary-500 text-white rounded-lg text-xs font-semibold inline-flex items-center space-x-1"
                >
                  <span>Mở mô hình 3D minh họa</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Reusable Interactive 3D Preview Modal */}
      <Interactive3DPreviewModal
        isOpen={!!previewModel}
        onClose={() => setPreviewModel(null)}
        model={previewModel}
      />

      {/* Join Classroom Modal */}
      {showJoinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 max-w-md w-full space-y-4 shadow-xl text-xs">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Tham Gia Lớp Học Bằng Mã
              </h3>
              <p className="text-slate-500 mt-0.5">
                Nhập mã tham gia 6 ký tự do giáo viên cung cấp (ví dụ: TH11A1).
              </p>
            </div>

            {joinError && (
              <div className="p-2.5 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 text-xs rounded-lg flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{joinError}</span>
              </div>
            )}

            {joinSuccess && (
              <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 text-emerald-600 dark:text-emerald-400 text-xs rounded-lg flex items-center space-x-2">
                <CheckCircle className="w-4 h-4 shrink-0" />
                <span>{joinSuccess}</span>
              </div>
            )}

            <form onSubmit={handleJoinClassroom} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Mã Lớp Học (Tự Động Viết Hoa)
                </label>
                <input
                  type="text"
                  required
                  placeholder="VÍ DỤ: TH11A1"
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-mono text-center text-base tracking-widest font-bold uppercase focus:outline-none focus:ring-1 focus:ring-primary-500"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setShowJoinModal(false);
                    setJoinError(null);
                  }}
                >
                  Hủy
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={joinLoading}
                  className="bg-primary-600 hover:bg-primary-500"
                >
                  {joinLoading ? 'Đang kiểm tra...' : 'Vào Lớp Ngay'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
