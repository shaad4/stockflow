import { GlassActionButton } from '@/components/liquid-glass/glass-action-button'

// StockFlow has no deployment API. This is the documented local action preview.
function previewDeployment() {
  return new Promise(resolve => window.setTimeout(resolve, 1400))
}

export default function DeployButton() {
  return (
    <GlassActionButton
      material="tinted"
      size="md"
      className="bg-[#315bd6] text-white"
      pendingLabel="Deploying…"
      successLabel="Deployed"
      onAction={previewDeployment}
      title="Preview the deployment interaction"
    >
      Deploy
    </GlassActionButton>
  )
}
