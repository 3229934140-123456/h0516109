import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Calendar, Users, MapPin } from 'lucide-react';
import Navbar from '../components/Navbar';
import SceneBadge from '../components/SceneBadge';
import SkillTag from '../components/SkillTag';
import { useAppStore } from '../store/useAppStore';
import { cn, CITIES, formatDate } from '../lib/utils';
import { SCENE_META, type SceneType } from '../../shared/types';
import { SKILLS } from '../mock/seedData';

interface FormData {
  scene: SceneType | '';
  title: string;
  city: string;
  maxMembers: number;
  deadline: string;
  description: string;
  skillsRequired: string[];
}

interface FormErrors {
  scene?: string;
  title?: string;
  city?: string;
  maxMembers?: string;
  deadline?: string;
  description?: string;
  skillsRequired?: string;
}

const CATEGORY_LABELS: Record<string, string> = {
  startup: '创业相关',
  competition: '参赛技能',
  gaming: '游戏技能',
  sports: '运动技能',
  general: '通用技能',
};

export default function CreatePostPage() {
  const navigate = useNavigate();
  const createPost = useAppStore((s) => s.createPost);

  const today = new Date().toISOString().split('T')[0];

  const [formData, setFormData] = useState<FormData>({
    scene: '',
    title: '',
    city: '',
    maxMembers: 4,
    deadline: '',
    description: '',
    skillsRequired: [],
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [customSkill, setCustomSkill] = useState('');

  const skillsByCategory = useMemo(() => {
    const grouped: Record<string, string[]> = {};
    SKILLS.forEach((skill) => {
      if (!grouped[skill.category]) {
        grouped[skill.category] = [];
      }
      grouped[skill.category].push(skill.name);
    });
    return grouped;
  }, []);

  const toggleSkill = (skillName: string) => {
    setFormData((prev) => {
      const exists = prev.skillsRequired.includes(skillName);
      return {
        ...prev,
        skillsRequired: exists
          ? prev.skillsRequired.filter((s) => s !== skillName)
          : [...prev.skillsRequired, skillName],
      };
    });
  };

  const removeSkill = (skillName: string) => {
    setFormData((prev) => ({
      ...prev,
      skillsRequired: prev.skillsRequired.filter((s) => s !== skillName),
    }));
  };

  const addCustomSkill = () => {
    const trimmed = customSkill.trim();
    if (trimmed && !formData.skillsRequired.includes(trimmed)) {
      setFormData((prev) => ({
        ...prev,
        skillsRequired: [...prev.skillsRequired, trimmed],
      }));
      setCustomSkill('');
    }
  };

  const handleCustomSkillKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addCustomSkill();
    }
  };

  const validate = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.scene) newErrors.scene = '请选择场景';
    if (!formData.title.trim()) newErrors.title = '请输入项目标题';
    if (!formData.city) newErrors.city = '请选择城市';
    if (!formData.maxMembers || formData.maxMembers < 2 || formData.maxMembers > 50)
      newErrors.maxMembers = '招募人数需在2-50之间';
    if (!formData.deadline) newErrors.deadline = '请选择截止日期';
    if (!formData.description.trim()) newErrors.description = '请填写项目介绍';
    if (formData.skillsRequired.length === 0) newErrors.skillsRequired = '请至少选择一项技能要求';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;

    const newPost = createPost({
      scene: formData.scene as SceneType,
      title: formData.title.trim(),
      city: formData.city,
      maxMembers: formData.maxMembers,
      deadline: new Date(formData.deadline).toISOString(),
      description: formData.description.trim(),
      skillsRequired: formData.skillsRequired,
    });

    navigate(`/post/${newPost.id}`);
  };

  return (
    <div className="min-h-screen bg-bg-page">
      <Navbar />

      <main className="max-w-5xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="section-title mb-2">发布招募帖</h1>
          <p className="text-slate-400">发布招募帖，找到理想的队友</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-10 gap-6">
          <div className="lg:col-span-7 space-y-6">
            <div className="card p-6 space-y-6">
              <div>
                <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-brand-gradient flex items-center justify-center text-white text-xs font-bold">1</span>
                  选择场景
                </h2>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                  {(Object.entries(SCENE_META) as [SceneType, typeof SCENE_META[SceneType]][]).map(
                    ([key, meta]) => {
                      const isSelected = formData.scene === key;
                      return (
                        <button
                          key={key}
                          onClick={() => {
                            setFormData((prev) => ({ ...prev, scene: key }));
                            if (errors.scene) setErrors((prev) => ({ ...prev, scene: undefined }));
                          }}
                          className={cn(
                            'flex flex-col items-center justify-center gap-2 p-4 rounded-xl border transition-all duration-200',
                            isSelected
                              ? 'border-orange-400 shadow-[0_0_20px_-4px_rgba(251,146,60,0.5)] bg-orange-500/5'
                              : 'border-bg-border bg-bg-card hover:border-bg-border hover:bg-bg-hover'
                          )}
                        >
                          <span className="text-2xl">{meta.emoji}</span>
                          <span
                            className={cn(
                              'text-xs font-medium',
                              isSelected ? meta.color : 'text-slate-400'
                            )}
                          >
                            {meta.label}
                          </span>
                        </button>
                      );
                    }
                  )}
                </div>
                {errors.scene && (
                  <p className="mt-2 text-xs text-red-400">{errors.scene}</p>
                )}
              </div>

              <div className="divider" />

              <div>
                <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-brand-gradient flex items-center justify-center text-white text-xs font-bold">2</span>
                  基本信息
                </h2>
                <div className="space-y-4">
                  <div>
                    <label className="label">项目标题</label>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) => {
                        setFormData((prev) => ({ ...prev, title: e.target.value }));
                        if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
                      }}
                      placeholder="一句话说明你的项目..."
                      className={cn(
                        'input-base',
                        errors.title && 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                      )}
                    />
                    {errors.title && (
                      <p className="mt-1.5 text-xs text-red-400">{errors.title}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="label flex items-center gap-1">
                        <MapPin size={14} />
                        城市
                      </label>
                      <select
                        value={formData.city}
                        onChange={(e) => {
                          setFormData((prev) => ({ ...prev, city: e.target.value }));
                          if (errors.city) setErrors((prev) => ({ ...prev, city: undefined }));
                        }}
                        className={cn(
                          'input-base appearance-none cursor-pointer',
                          errors.city && 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                        )}
                      >
                        <option value="">请选择城市</option>
                        {CITIES.map((city) => (
                          <option key={city} value={city}>
                            {city}
                          </option>
                        ))}
                      </select>
                      {errors.city && (
                        <p className="mt-1.5 text-xs text-red-400">{errors.city}</p>
                      )}
                    </div>

                    <div>
                      <label className="label flex items-center gap-1">
                        <Users size={14} />
                        招募人数
                      </label>
                      <input
                        type="number"
                        min={2}
                        max={50}
                        value={formData.maxMembers}
                        onChange={(e) => {
                          const val = parseInt(e.target.value) || 0;
                          setFormData((prev) => ({ ...prev, maxMembers: val }));
                          if (errors.maxMembers)
                            setErrors((prev) => ({ ...prev, maxMembers: undefined }));
                        }}
                        className={cn(
                          'input-base',
                          errors.maxMembers && 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                        )}
                      />
                      {errors.maxMembers && (
                        <p className="mt-1.5 text-xs text-red-400">{errors.maxMembers}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="label flex items-center gap-1">
                      <Calendar size={14} />
                      截止日期
                    </label>
                    <input
                      type="date"
                      min={today}
                      value={formData.deadline}
                      onChange={(e) => {
                        setFormData((prev) => ({ ...prev, deadline: e.target.value }));
                        if (errors.deadline)
                          setErrors((prev) => ({ ...prev, deadline: undefined }));
                      }}
                      className={cn(
                        'input-base',
                        errors.deadline && 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                      )}
                    />
                    {errors.deadline && (
                      <p className="mt-1.5 text-xs text-red-400">{errors.deadline}</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="divider" />

              <div>
                <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-brand-gradient flex items-center justify-center text-white text-xs font-bold">3</span>
                  项目介绍
                </h2>
                <textarea
                  rows={5}
                  value={formData.description}
                  onChange={(e) => {
                    setFormData((prev) => ({ ...prev, description: e.target.value }));
                    if (errors.description)
                      setErrors((prev) => ({ ...prev, description: undefined }));
                  }}
                  placeholder="详细介绍你的项目，包括背景、目标、工作方式、福利等..."
                  className={cn(
                    'input-base resize-y min-h-[120px]',
                    errors.description && 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                  )}
                />
                {errors.description && (
                  <p className="mt-1.5 text-xs text-red-400">{errors.description}</p>
                )}
              </div>

              <div className="divider" />

              <div>
                <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-brand-gradient flex items-center justify-center text-white text-xs font-bold">4</span>
                  技能要求
                </h2>

                {formData.skillsRequired.length > 0 && (
                  <div className="mb-4 flex flex-wrap gap-2">
                    {formData.skillsRequired.map((skill) => (
                      <SkillTag
                        key={skill}
                        name={skill}
                        onRemove={() => removeSkill(skill)}
                        matched
                      />
                    ))}
                  </div>
                )}

                <div className="space-y-4">
                  {Object.entries(skillsByCategory).map(([category, skills]) => (
                    <div key={category}>
                      <h3 className="text-xs font-medium text-slate-400 mb-2 uppercase tracking-wider">
                        {CATEGORY_LABELS[category] || category}
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {skills.map((skill) => {
                          const isSelected = formData.skillsRequired.includes(skill);
                          return (
                            <button
                              key={skill}
                              onClick={() => {
                                toggleSkill(skill);
                                if (errors.skillsRequired)
                                  setErrors((prev) => ({ ...prev, skillsRequired: undefined }));
                              }}
                              className={cn(
                                'chip',
                                isSelected ? 'chip-active' : 'chip-inactive'
                              )}
                            >
                              {skill}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}

                  <div>
                    <h3 className="text-xs font-medium text-slate-400 mb-2 uppercase tracking-wider">
                      自定义技能
                    </h3>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={customSkill}
                        onChange={(e) => setCustomSkill(e.target.value)}
                        onKeyDown={handleCustomSkillKeyDown}
                        placeholder="添加自定义技能"
                        className="input-base flex-1"
                      />
                      <button
                        onClick={addCustomSkill}
                        className="btn-secondary"
                        disabled={!customSkill.trim()}
                      >
                        <Plus size={18} />
                        添加
                      </button>
                    </div>
                  </div>
                </div>

                {errors.skillsRequired && (
                  <p className="mt-3 text-xs text-red-400">{errors.skillsRequired}</p>
                )}
              </div>

              <div className="divider" />

              <div className="flex justify-end gap-3 pt-2">
                <button onClick={() => navigate(-1)} className="btn-secondary">
                  取消
                </button>
                <button onClick={handleSubmit} className="btn-primary">
                  立即发布
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-3">
            <div className="card p-5 sticky top-24">
              <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
                📱 发布预览
              </h3>
              <div className="divider mb-4" />

              <div className="bg-bg rounded-xl p-4 border border-bg-border space-y-4">
                <div className="flex items-start justify-between gap-2">
                  {formData.scene ? (
                    <SceneBadge scene={formData.scene} size="sm" />
                  ) : (
                    <div className="h-8 w-8 rounded-lg bg-bg-card border border-bg-border flex items-center justify-center">
                      <span className="text-slate-500 text-xs">?</span>
                    </div>
                  )}
                  {formData.city && (
                    <div className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-bg border border-bg-border text-slate-400 text-[10px] flex-shrink-0">
                      <MapPin size={10} />
                      <span>{formData.city}</span>
                    </div>
                  )}
                </div>

                <h4 className="font-bold text-sm text-white line-clamp-2 min-h-[40px]">
                  {formData.title || <span className="text-slate-500">你的项目标题...</span>}
                </h4>

                <p className="text-slate-400 text-xs line-clamp-3 min-h-[48px] leading-relaxed">
                  {formData.description || (
                    <span className="text-slate-500">项目介绍将显示在这里...</span>
                  )}
                </p>

                {formData.skillsRequired.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {formData.skillsRequired.slice(0, 5).map((skill) => (
                      <SkillTag key={skill} name={skill} size="sm" />
                    ))}
                    {formData.skillsRequired.length > 5 && (
                      <span className="chip px-2 py-0.5 text-[10px] bg-bg-card border-bg-border text-slate-400">
                        +{formData.skillsRequired.length - 5}
                      </span>
                    )}
                  </div>
                )}

                <div className="divider" />

                <div className="space-y-2">
                  <div className="h-2 rounded-full bg-bg border border-bg-border overflow-hidden">
                    <div
                      className="h-full bg-brand-gradient rounded-full"
                      style={{ width: `${Math.min((1 / Math.max(formData.maxMembers, 1)) * 100, 100)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span>1 / {formData.maxMembers || 0}人</span>
                    {formData.deadline && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar size={10} />
                        {formatDate(formData.deadline)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
