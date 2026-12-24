import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { Gender, HolderStatus, PolicyHolder } from '../../types';
import { todayISO } from '../../utils/format';
import { isValidEmail, isValidIndianPhone } from '../../utils/validation';
import { Modal } from '../ui/Modal';

interface PolicyHolderModalProps {
  open: boolean;
  onClose: () => void;
  editingHolder?: PolicyHolder | null;
}

const RELATIONSHIPS = ['Spouse', 'Father', 'Mother', 'Son', 'Daughter', 'Brother', 'Sister', 'Other'];

export function PolicyHolderModal({ open, onClose, editingHolder }: PolicyHolderModalProps) {
  const { data, currentUser, addHolder, updateHolder } = useApp();
  const { showToast } = useToast();
  const agents = data.users.filter((u) => u.role === 'Agent' || u.role === 'Manager');

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    dateOfBirth: '1990-01-01',
    gender: 'Male' as Gender,
    address: '',
    city: '',
    state: '',
    occupation: '',
    annualIncome: '',
    nomineeName: '',
    nomineeRelationship: 'Spouse',
    registrationDate: todayISO(),
    status: 'Active' as HolderStatus,
    assignedAgentId: currentUser?.role === 'Agent' ? currentUser.id : agents[0]?.id ?? 'USR-003',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (editingHolder) {
      setForm({
        fullName: editingHolder.fullName,
        email: editingHolder.email,
        phone: editingHolder.phone,
        dateOfBirth: editingHolder.dateOfBirth,
        gender: editingHolder.gender,
        address: editingHolder.address,
        city: editingHolder.city,
        state: editingHolder.state,
        occupation: editingHolder.occupation,
        annualIncome: String(editingHolder.annualIncome),
        nomineeName: editingHolder.nomineeName,
        nomineeRelationship: editingHolder.nomineeRelationship,
        registrationDate: editingHolder.registrationDate,
        status: editingHolder.status,
        assignedAgentId: editingHolder.assignedAgentId,
      });
    } else {
      setForm({
        fullName: '',
        email: '',
        phone: '',
        dateOfBirth: '1990-06-15',
        gender: 'Male',
        address: '',
        city: '',
        state: '',
        occupation: '',
        annualIncome: '',
        nomineeName: '',
        nomineeRelationship: 'Spouse',
        registrationDate: todayISO(),
        status: 'Active',
        assignedAgentId: currentUser?.role === 'Agent' ? currentUser.id : agents[0]?.id ?? 'USR-003',
      });
    }
  }, [open, editingHolder, currentUser]);

  const validate = () => {
    const next: Record<string, string> = {};
    if (!form.fullName.trim()) next.fullName = 'Full name is required.';
    if (!isValidEmail(form.email)) {
      next.email = 'Enter a valid email address.';
    } else {
      const duplicate = data.holders.find(
        (h) =>
          h.email.toLowerCase() === form.email.trim().toLowerCase() &&
          h.id !== editingHolder?.id
      );
      if (duplicate) next.email = `Email is already registered to ${duplicate.fullName} (${duplicate.id}).`;
    }
    if (!isValidIndianPhone(form.phone)) {
      next.phone = 'Enter a valid 10-digit Indian mobile number.';
    }
    if (!form.dateOfBirth) next.dateOfBirth = 'Date of birth is required.';
    if (!form.address.trim()) next.address = 'Address is required.';
    if (!form.city.trim()) next.city = 'City is required.';
    if (!form.occupation.trim()) next.occupation = 'Occupation is required.';
    const income = Number(form.annualIncome);
    if (!form.annualIncome || Number.isNaN(income) || income < 0) {
      next.annualIncome = 'Enter a valid annual income in INR.';
    }
    if (!form.nomineeName.trim()) next.nomineeName = 'Nominee name is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    const assignedAgent = data.users.find((u) => u.id === form.assignedAgentId);

    const payload = {
      fullName: form.fullName.trim(),
      email: form.email.trim().toLowerCase(),
      phone: form.phone.replace(/\D/g, '').slice(-10),
      dateOfBirth: form.dateOfBirth,
      gender: form.gender,
      address: form.address.trim(),
      city: form.city.trim(),
      state: form.state.trim() || 'India',
      occupation: form.occupation.trim(),
      annualIncome: Number(form.annualIncome),
      nomineeName: form.nomineeName.trim(),
      nomineeRelationship: form.nomineeRelationship,
      registrationDate: form.registrationDate,
      status: form.status,
      assignedAgentId: form.assignedAgentId,
      assignedAgentName: assignedAgent?.name ?? 'Assigned Advisor',
    };

    if (editingHolder) {
      updateHolder(editingHolder.id, payload);
      showToast('Policy holder updated', 'success', `${payload.fullName} (${editingHolder.id})`);
    } else {
      const created = addHolder(payload);
      showToast('Policy holder registered', 'success', `Assigned ID: ${created.id}`);
    }
    onClose();
  };

  const fieldCls = (key: string) =>
    `h-10 w-full rounded-lg border bg-white px-3 text-sm text-[#1F2937] outline-none transition-colors focus:border-[#7C3AED] dark:bg-[#1E1B2B] dark:text-[#F1EFFA] dark:focus:border-[#9F67FF] ${
      errors[key]
        ? 'border-red-500'
        : 'border-[#D8D0F0] dark:border-[#2E2944]'
    }`;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingHolder ? `Edit Policy Holder (${editingHolder.id})` : 'Register New Policy Holder'}
      subtitle={
        editingHolder
          ? 'Update profile, contact, or nominee information.'
          : 'Holder ID will be auto-generated upon saving.'
      }
      size="xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E5E0F5] px-4 py-2 text-sm font-medium text-[#374151] hover:bg-[#F8F7FC] dark:border-[#2A263D] dark:text-[#D1CBE3] dark:hover:bg-[#1E1B2B]"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="holder-form"
            className="rounded-lg bg-[#7C3AED] px-5 py-2 text-sm font-medium text-white hover:bg-[#6D28D9]"
          >
            {editingHolder ? 'Save Changes' : 'Register Holder'}
          </button>
        </>
      }
    >
      <form id="holder-form" onSubmit={handleSubmit} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Full Name *
            </label>
            <input
              type="text"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              placeholder="e.g. Aarohi Deshpande"
              className={fieldCls('fullName')}
            />
            {errors.fullName && <p className="mt-1 text-xs text-red-600">{errors.fullName}</p>}
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Email Address *
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="name@example.in"
              className={fieldCls('email')}
            />
            {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Phone Number (10 digits) *
            </label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="9820123456"
              className={fieldCls('phone')}
            />
            {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone}</p>}
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Date of Birth *
            </label>
            <input
              type="date"
              value={form.dateOfBirth}
              onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
              className={fieldCls('dateOfBirth')}
            />
            {errors.dateOfBirth && <p className="mt-1 text-xs text-red-600">{errors.dateOfBirth}</p>}
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Gender
            </label>
            <select
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value as Gender })}
              className={fieldCls('gender')}
            >
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Registration Date
            </label>
            <input
              type="date"
              value={form.registrationDate}
              onChange={(e) => setForm({ ...form, registrationDate: e.target.value })}
              className={fieldCls('registrationDate')}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-3">
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Residential Address *
            </label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="House/Flat No, Street, Locality"
              className={fieldCls('address')}
            />
            {errors.address && <p className="mt-1 text-xs text-red-600">{errors.address}</p>}
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              City *
            </label>
            <input
              type="text"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              placeholder="e.g. Mumbai"
              className={fieldCls('city')}
            />
            {errors.city && <p className="mt-1 text-xs text-red-600">{errors.city}</p>}
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              State
            </label>
            <input
              type="text"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              placeholder="e.g. Maharashtra"
              className={fieldCls('state')}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Status
            </label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as HolderStatus })}
              className={fieldCls('status')}
            >
              <option value="Active">Active</option>
              <option value="Pending KYC">Pending KYC</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Occupation *
            </label>
            <input
              type="text"
              value={form.occupation}
              onChange={(e) => setForm({ ...form, occupation: e.target.value })}
              placeholder="e.g. Engineer"
              className={fieldCls('occupation')}
            />
            {errors.occupation && <p className="mt-1 text-xs text-red-600">{errors.occupation}</p>}
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Annual Income (₹) *
            </label>
            <input
              type="number"
              min="0"
              value={form.annualIncome}
              onChange={(e) => setForm({ ...form, annualIncome: e.target.value })}
              placeholder="1200000"
              className={`${fieldCls('annualIncome')} tabular-nums`}
            />
            {errors.annualIncome && <p className="mt-1 text-xs text-red-600">{errors.annualIncome}</p>}
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Assigned Advisor
            </label>
            <select
              value={form.assignedAgentId}
              disabled={currentUser?.role === 'Agent'}
              onChange={(e) => setForm({ ...form, assignedAgentId: e.target.value })}
              className={fieldCls('assignedAgentId')}
            >
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.role})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 border-t border-[#E5E0F5] pt-4 sm:grid-cols-2 dark:border-[#2A263D]">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Nominee Name *
            </label>
            <input
              type="text"
              value={form.nomineeName}
              onChange={(e) => setForm({ ...form, nomineeName: e.target.value })}
              placeholder="Full name of nominee"
              className={fieldCls('nomineeName')}
            />
            {errors.nomineeName && <p className="mt-1 text-xs text-red-600">{errors.nomineeName}</p>}
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Nominee Relationship
            </label>
            <select
              value={form.nomineeRelationship}
              onChange={(e) => setForm({ ...form, nomineeRelationship: e.target.value })}
              className={fieldCls('nomineeRelationship')}
            >
              {RELATIONSHIPS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        </div>
      </form>
    </Modal>
  );
}
