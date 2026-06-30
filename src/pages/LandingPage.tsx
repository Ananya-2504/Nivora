import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  MapPin,
  Users,
  Map,
  Bell,
  Award,
  BarChart3,
  Camera,
  Clock,
  Shield,
  ArrowRight,
  CheckCircle,
} from 'lucide-react';
import { BRAND_NAME, BRAND_TAGLINE } from '@/constants/brand';

const features = [
  {
    icon: MapPin,
    title: 'Easy Reporting',
    description: 'Report issues in seconds with our intuitive interface. Add photos, location, and details effortlessly.',
  },
  {
    icon: Map,
    title: 'Interactive Maps',
    description: 'View all reported issues on an interactive map. Find problems near you and track their status.',
  },
  {
    icon: Users,
    title: 'Community Voting',
    description: 'Upvote issues that matter to you. Help prioritize problems that need immediate attention.',
  },
  {
    icon: Clock,
    title: 'Real-time Updates',
    description: 'Get instant notifications when issues are updated. Track progress from report to resolution.',
  },
  {
    icon: Award,
    title: 'Gamification',
    description: 'Earn badges and points for your contributions. Climb the leaderboard and top the Nivora community rankings.',
  },
  {
    icon: Shield,
    title: 'Anonymous Reporting',
    description: 'Choose to report anonymously. Your identity is protected while issues get resolved.',
  },
];

const steps = [
  {
    number: '01',
    title: 'Report an Issue',
    description: 'Snap a photo, mark the location on the map, and describe the problem you see.',
  },
  {
    number: '02',
    title: 'Community Verifies',
    description: 'Other citizens verify the issue, upvote it, and add more context.',
  },
  {
    number: '03',
    title: 'Authorities Act',
    description: 'Local departments receive the report and assign resources to resolve it.',
  },
  {
    number: '04',
    title: 'Problem Solved',
    description: 'Track the progress and get notified when the issue is resolved.',
  },
];

const stats = [
  { value: '10K+', label: 'Issues Resolved' },
  { value: '5K+', label: 'Active Citizens' },
  { value: '200+', label: 'Communities' },
  { value: '95%', label: 'Resolution Rate' },
];

export default function LandingPage() {
  return (
    <div className="overflow-hidden">
      <section className="relative min-h-[90vh] flex items-center">
        <div className="absolute inset-0 bg-gradient-to-br from-primary-50 via-white to-secondary-50 dark:from-neutral-900 dark:via-neutral-950 dark:to-neutral-900" />
        <div className="absolute inset-0 bg-[url('https://images.pexels.com/photos/1108701/pexels-photo-1108701.jpeg?auto=compress&cs=tinysrgb&w=1260')] bg-cover bg-center opacity-5 dark:opacity-10" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
            >
              <span className="inline-flex items-center px-4 py-2 rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 text-sm font-medium mb-6">
                <Bell className="w-4 h-4 mr-2" />
                New: Real-time notifications now available
              </span>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-neutral-900 dark:text-white leading-tight">
                <span className="text-gradient">{BRAND_NAME}</span>
                <span className="block mt-2 text-3xl sm:text-4xl lg:text-5xl font-semibold text-neutral-800 dark:text-neutral-100">
                  {BRAND_TAGLINE}
                </span>
              </h1>

              <p className="mt-6 text-xl text-neutral-600 dark:text-neutral-300 max-w-lg">
                Report local issues with AI-powered triage, route them to the right department,
                and track every step from report to resolution.
              </p>

              <div className="mt-10 flex flex-col sm:flex-row gap-4">
                <Link
                  to="/register"
                  className="btn-primary btn-lg inline-flex items-center justify-center"
                >
                  Get Started Free
                  <ArrowRight className="ml-2 w-5 h-5" />
                </Link>
                <Link
                  to="/issues"
                  className="btn-outline btn-lg inline-flex items-center justify-center"
                >
                  <MapPin className="mr-2 w-5 h-5" />
                  View Issues
                </Link>
              </div>

              <div className="mt-10 flex items-center space-x-6">
                <div className="flex -space-x-2">
                  {[1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className="w-10 h-10 rounded-full border-2 border-white dark:border-neutral-800 bg-gradient-to-br from-primary-400 to-secondary-400"
                    />
                  ))}
                </div>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">
                  <span className="font-semibold text-neutral-900 dark:text-white">500+</span> citizens joined this week
                </p>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="relative hidden lg:block"
            >
              <div className="relative">
                <div className="absolute -inset-4 bg-gradient-to-r from-primary-400 to-secondary-400 rounded-3xl blur-3xl opacity-20" />
                <img
                  src="https://images.pexels.com/photos/3184291/pexels-photo-3184291.jpeg?auto=compress&cs=tinysrgb&w=1260"
                  alt="Community collaboration"
                  className="relative rounded-2xl shadow-2xl w-full object-cover"
                />
              </div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
                className="absolute -bottom-6 -left-6 bg-white dark:bg-neutral-800 rounded-xl shadow-lg p-4 flex items-center space-x-3"
              >
                <div className="w-12 h-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                  <CheckCircle className="w-6 h-6 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-neutral-900 dark:text-white">Issue Resolved</p>
                  <p className="text-xs text-neutral-500">Pothole on Main St.</p>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8 }}
                className="absolute -top-6 -right-6 bg-white dark:bg-neutral-800 rounded-xl shadow-lg p-4"
              >
                <div className="flex items-center space-x-2">
                  <Users className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                  <span className="text-sm font-medium text-neutral-900 dark:text-white">+24 verifications</span>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      <section className="py-16 bg-white dark:bg-neutral-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="text-center"
              >
                <p className="text-4xl font-bold text-primary-600 dark:text-primary-400">{stat.value}</p>
                <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">{stat.label}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="py-24 bg-neutral-50 dark:bg-neutral-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center max-w-3xl mx-auto mb-16"
          >
            <h2 className="text-3xl sm:text-4xl font-bold text-neutral-900 dark:text-white">
              Everything you need to improve your community
            </h2>
            <p className="mt-4 text-lg text-neutral-600 dark:text-neutral-400">
              Powerful features designed to make issue reporting and resolution seamless for everyone.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="card-hover p-6"
              >
                <div className="w-12 h-12 rounded-xl bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center mb-4">
                  <feature.icon className="w-6 h-6 text-primary-600 dark:text-primary-400" />
                </div>
                <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-2">
                  {feature.title}
                </h3>
                <p className="text-neutral-600 dark:text-neutral-400">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="py-24 bg-white dark:bg-neutral-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center max-w-3xl mx-auto mb-16"
          >
            <h2 className="text-3xl sm:text-4xl font-bold text-neutral-900 dark:text-white">
              How it works
            </h2>
            <p className="mt-4 text-lg text-neutral-600 dark:text-neutral-400">
              Four simple steps to transform your community
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step, index) => (
              <motion.div
                key={step.number}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.15 }}
                className="relative"
              >
                <div className="text-6xl font-bold text-primary-100 dark:text-primary-900/30 mb-4">
                  {step.number}
                </div>
                <h3 className="text-xl font-semibold text-neutral-900 dark:text-white mb-2">
                  {step.title}
                </h3>
                <p className="text-neutral-600 dark:text-neutral-400">{step.description}</p>
                {index < steps.length - 1 && (
                  <div className="hidden lg:block absolute top-8 left-full w-full h-0.5 bg-gradient-to-r from-primary-200 to-transparent dark:from-primary-800/30" />
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-24 bg-gradient-to-br from-primary-600 to-secondary-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              Ready to make a difference?
            </h2>
            <p className="text-xl text-white/80 max-w-2xl mx-auto mb-8">
              Join thousands of citizens who are actively improving their communities.
              Your first report could change everything.
            </p>
            <Link
              to="/register"
              className="inline-flex items-center px-8 py-4 rounded-xl bg-white text-primary-600 font-semibold hover:bg-neutral-100 transition-colors"
            >
              Get Started Free
              <ArrowRight className="ml-2 w-5 h-5" />
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
