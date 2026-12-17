const { withInfoPlist } = require('@expo/config-plugins')

/**
 * Ensures Info.plist matches actual app permissions and appearance for App Store review:
 * - Removes unused background-location and motion purpose strings (app only requests when-in-use location).
 * - Aligns UIUserInterfaceStyle with app.json's dark-only interface.
 */
module.exports = function withStoreCompliance(config) {
  return withInfoPlist(config, mod => {
    delete mod.modResults.NSLocationAlwaysUsageDescription
    delete mod.modResults.NSLocationAlwaysAndWhenInUseUsageDescription
    delete mod.modResults.NSLocationTemporaryUsageDescriptionDictionary
    delete mod.modResults.NSMotionUsageDescription
    mod.modResults.UIUserInterfaceStyle = 'Dark'
    mod.modResults.CFBundleLocalizations = ['tr', 'en']
    return mod
  })
}
