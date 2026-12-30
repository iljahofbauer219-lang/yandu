/**
 * 货盘仓库静态目录数据模块（自 PalletWarehousePage.tsx 原样抽离，抽离前后已做结构化对账：节点数/key 集合/每节点名称与图标完全一致）。
 * 内容：三级类目图标资产 import + MOCK_CATEGORIES（一二级类目树）+ MOCK_TERTIARY_CATALOG（三级类目 flyout 图标网格唯一来源）。
 * 警示（历史坑）：重构抽离内联数据数组会静默丢条目/字段——后续增删条目务必同步核对渲染效果。
 */
// 汽车内饰用品三级类目图标：原创白底商品缩略图（视觉规格同 1688 类目图标），flyout 内以 <img> 渲染
import iconOtherInterior from '../assets/pallet-warehouse-mock/tertiary/other-interior.png'
import iconPhoneMount from '../assets/pallet-warehouse-mock/tertiary/phone-mount.png'
import iconStorageBag from '../assets/pallet-warehouse-mock/tertiary/storage-bag.png'
import iconPerfume from '../assets/pallet-warehouse-mock/tertiary/perfume.png'
import iconSunShade from '../assets/pallet-warehouse-mock/tertiary/sun-shade.png'
import iconHeadrest from '../assets/pallet-warehouse-mock/tertiary/headrest.png'
import iconOrnament from '../assets/pallet-warehouse-mock/tertiary/ornament.png'
import iconHanging from '../assets/pallet-warehouse-mock/tertiary/hanging.png'
import iconKeyCase from '../assets/pallet-warehouse-mock/tertiary/key-case.png'
import iconWheelCover from '../assets/pallet-warehouse-mock/tertiary/wheel-cover.png'
import iconLumbarSupport from '../assets/pallet-warehouse-mock/tertiary/lumbar-support.png'
import iconCupHolder from '../assets/pallet-warehouse-mock/tertiary/cup-holder.png'
import iconParkingPlate from '../assets/pallet-warehouse-mock/tertiary/parking-plate.png'
import iconInflatableBed from '../assets/pallet-warehouse-mock/tertiary/inflatable-bed.png'
import iconBeltPad from '../assets/pallet-warehouse-mock/tertiary/belt-pad.png'
import iconAntiSlipMat from '../assets/pallet-warehouse-mock/tertiary/anti-slip-mat.png'
import iconCurtain from '../assets/pallet-warehouse-mock/tertiary/curtain.png'
import iconPedal from '../assets/pallet-warehouse-mock/tertiary/pedal.png'
import iconArmrestPad from '../assets/pallet-warehouse-mock/tertiary/armrest-pad.png'
import iconGearCover from '../assets/pallet-warehouse-mock/tertiary/gear-cover.png'
import iconGlassesClip from '../assets/pallet-warehouse-mock/tertiary/glasses-clip.png'
import iconArmrestBox from '../assets/pallet-warehouse-mock/tertiary/armrest-box.png'
import iconTissueBox from '../assets/pallet-warehouse-mock/tertiary/tissue-box.png'
import iconAshtray from '../assets/pallet-warehouse-mock/tertiary/ashtray.png'
import iconTableBoard from '../assets/pallet-warehouse-mock/tertiary/table-board.png'
import iconCharcoal from '../assets/pallet-warehouse-mock/tertiary/charcoal.png'
import iconWheelBooster from '../assets/pallet-warehouse-mock/tertiary/wheel-booster.png'
import iconDashMat from '../assets/pallet-warehouse-mock/tertiary/dash-mat.png'
import iconKickPad from '../assets/pallet-warehouse-mock/tertiary/kick-pad.png'
import iconPerfumeSeat from '../assets/pallet-warehouse-mock/tertiary/perfume-seat.png'
import iconThermometer from '../assets/pallet-warehouse-mock/tertiary/thermometer.png'
import iconVisorMirror from '../assets/pallet-warehouse-mock/tertiary/visor-mirror.png'
import iconStaticStick from '../assets/pallet-warehouse-mock/tertiary/static-stick.png'
import iconCdCase from '../assets/pallet-warehouse-mock/tertiary/cd-case.png'
import iconCompass from '../assets/pallet-warehouse-mock/tertiary/compass.png'
// 车身及附件三级类目图标：原创白底商品缩略图（视觉规格同 1688 类目图标）
import iconBodyOther from '../assets/pallet-warehouse-mock/tertiary/body-other.png'
import iconBodyCab from '../assets/pallet-warehouse-mock/tertiary/body-cab.png'
import iconBodyPlateFrame from '../assets/pallet-warehouse-mock/tertiary/body-plate-frame.png'
import iconBodyWindowLifter from '../assets/pallet-warehouse-mock/tertiary/body-window-lifter.png'
import iconBodyHorn from '../assets/pallet-warehouse-mock/tertiary/body-horn.png'
import iconBodyValve from '../assets/pallet-warehouse-mock/tertiary/body-valve.png'
import iconBodyMirror from '../assets/pallet-warehouse-mock/tertiary/body-mirror.png'
import iconBodyWiper from '../assets/pallet-warehouse-mock/tertiary/body-wiper.png'
import iconBodyExhaustPipe from '../assets/pallet-warehouse-mock/tertiary/body-exhaust-pipe.png'
import iconBodyHandle from '../assets/pallet-warehouse-mock/tertiary/body-handle.png'
import iconBodySealStrip from '../assets/pallet-warehouse-mock/tertiary/body-seal-strip.png'
import iconBodyGrille from '../assets/pallet-warehouse-mock/tertiary/body-grille.png'
import iconBodyAntenna from '../assets/pallet-warehouse-mock/tertiary/body-antenna.png'
import iconBodyBearing from '../assets/pallet-warehouse-mock/tertiary/body-bearing.png'
import iconBodyLuggageRack from '../assets/pallet-warehouse-mock/tertiary/body-luggage-rack.png'
import iconBodySeat from '../assets/pallet-warehouse-mock/tertiary/body-seat.png'
import iconBodyBumper from '../assets/pallet-warehouse-mock/tertiary/body-bumper.png'
import iconBodyMuffler from '../assets/pallet-warehouse-mock/tertiary/body-muffler.png'
import iconBodyUnderGuard from '../assets/pallet-warehouse-mock/tertiary/body-under-guard.png'
import iconBodySideMirror from '../assets/pallet-warehouse-mock/tertiary/body-side-mirror.png'
import iconBodyBattery from '../assets/pallet-warehouse-mock/tertiary/body-battery.png'
import iconBodyFender from '../assets/pallet-warehouse-mock/tertiary/body-fender.png'
import iconBodyStamping from '../assets/pallet-warehouse-mock/tertiary/body-stamping.png'
import iconBodyDoor from '../assets/pallet-warehouse-mock/tertiary/body-door.png'
import iconBodyGlass from '../assets/pallet-warehouse-mock/tertiary/body-glass.png'
import iconBodyAirbag from '../assets/pallet-warehouse-mock/tertiary/body-airbag.png'
import iconBodyShell from '../assets/pallet-warehouse-mock/tertiary/body-shell.png'
// 剩余 12 个二级类目三级图标：原创白底商品缩略图（视觉规格同 1688 类目瓷砖）
import iconExtOther from '../assets/pallet-warehouse-mock/tertiary/ext-other.png'
import iconExtCarCover from '../assets/pallet-warehouse-mock/tertiary/ext-car-cover.png'
import iconExtBodySticker from '../assets/pallet-warehouse-mock/tertiary/ext-body-sticker.png'
import iconExtOrnament from '../assets/pallet-warehouse-mock/tertiary/ext-ornament.png'
import iconExtBumperStrip from '../assets/pallet-warehouse-mock/tertiary/ext-bumper-strip.png'
import iconExtSnowShade from '../assets/pallet-warehouse-mock/tertiary/ext-snow-shade.png'
import iconExtWheelCap from '../assets/pallet-warehouse-mock/tertiary/ext-wheel-cap.png'
import iconExtBlindMirror from '../assets/pallet-warehouse-mock/tertiary/ext-blind-mirror.png'
import iconExtBodyKit from '../assets/pallet-warehouse-mock/tertiary/ext-body-kit.png'
import iconExtMudFlap from '../assets/pallet-warehouse-mock/tertiary/ext-mud-flap.png'
import iconExtSpoiler from '../assets/pallet-warehouse-mock/tertiary/ext-spoiler.png'
import iconExtRainGuard from '../assets/pallet-warehouse-mock/tertiary/ext-rain-guard.png'
import iconExtWindowFilm from '../assets/pallet-warehouse-mock/tertiary/ext-window-film.png'
import iconExtTireCover from '../assets/pallet-warehouse-mock/tertiary/ext-tire-cover.png'
import iconExtWindowTrim from '../assets/pallet-warehouse-mock/tertiary/ext-window-trim.png'
import iconExtLogo from '../assets/pallet-warehouse-mock/tertiary/ext-logo.png'
import iconExtFuelCap from '../assets/pallet-warehouse-mock/tertiary/ext-fuel-cap.png'
import iconExtDisturber from '../assets/pallet-warehouse-mock/tertiary/ext-disturber.png'
import iconExtStabilizer from '../assets/pallet-warehouse-mock/tertiary/ext-stabilizer.png'
import iconExtDoorHandle from '../assets/pallet-warehouse-mock/tertiary/ext-door-handle.png'
import iconExtInsectNet from '../assets/pallet-warehouse-mock/tertiary/ext-insect-net.png'
import iconExtSoundCotton from '../assets/pallet-warehouse-mock/tertiary/ext-sound-cotton.png'
import iconExtWheelArch from '../assets/pallet-warehouse-mock/tertiary/ext-wheel-arch.png'
import iconExtWrapFilm from '../assets/pallet-warehouse-mock/tertiary/ext-wrap-film.png'
import iconExtLightBrow from '../assets/pallet-warehouse-mock/tertiary/ext-light-brow.png'
import iconExtLightFrame from '../assets/pallet-warehouse-mock/tertiary/ext-light-frame.png'
import iconExtMirrorFilm from '../assets/pallet-warehouse-mock/tertiary/ext-mirror-film.png'
import iconExtPaintFilm from '../assets/pallet-warehouse-mock/tertiary/ext-paint-film.png'
import iconExtHeadlightFilm from '../assets/pallet-warehouse-mock/tertiary/ext-headlight-film.png'
import iconExtSunroof from '../assets/pallet-warehouse-mock/tertiary/ext-sunroof.png'
import iconExtCaliperCover from '../assets/pallet-warehouse-mock/tertiary/ext-caliper-cover.png'
import iconExtBikeRack from '../assets/pallet-warehouse-mock/tertiary/ext-bike-rack.png'
import iconExtElSheet from '../assets/pallet-warehouse-mock/tertiary/ext-el-sheet.png'
import iconMotoBag from '../assets/pallet-warehouse-mock/tertiary/moto-bag.png'
import iconMotoParts from '../assets/pallet-warehouse-mock/tertiary/moto-parts.png'
import iconMotoHelmet from '../assets/pallet-warehouse-mock/tertiary/moto-helmet.png'
import iconMotoProtect from '../assets/pallet-warehouse-mock/tertiary/moto-protect.png'
import iconMotoIntercom from '../assets/pallet-warehouse-mock/tertiary/moto-intercom.png'
import iconMotoTailBox from '../assets/pallet-warehouse-mock/tertiary/moto-tail-box.png'
import iconMotoMirror from '../assets/pallet-warehouse-mock/tertiary/moto-mirror.png'
import iconMotoVisor from '../assets/pallet-warehouse-mock/tertiary/moto-visor.png'
import iconMotoEngine from '../assets/pallet-warehouse-mock/tertiary/moto-engine.png'
import iconMotoSeat from '../assets/pallet-warehouse-mock/tertiary/moto-seat.png'
import iconMotoGrip from '../assets/pallet-warehouse-mock/tertiary/moto-grip.png'
import iconMotoWindshield from '../assets/pallet-warehouse-mock/tertiary/moto-windshield.png'
import iconMotoExhaust from '../assets/pallet-warehouse-mock/tertiary/moto-exhaust.png'
import iconMotoMeter from '../assets/pallet-warehouse-mock/tertiary/moto-meter.png'
import iconMotoFootboard from '../assets/pallet-warehouse-mock/tertiary/moto-footboard.png'
import iconMotoDecal from '../assets/pallet-warehouse-mock/tertiary/moto-decal.png'
import iconMotoTransmission from '../assets/pallet-warehouse-mock/tertiary/moto-transmission.png'
import iconMotoLever from '../assets/pallet-warehouse-mock/tertiary/moto-lever.png'
import iconMotoFender from '../assets/pallet-warehouse-mock/tertiary/moto-fender.png'
import iconMotoBumper from '../assets/pallet-warehouse-mock/tertiary/moto-bumper.png'
import iconMotoFrame from '../assets/pallet-warehouse-mock/tertiary/moto-frame.png'
import iconMotoKey from '../assets/pallet-warehouse-mock/tertiary/moto-key.png'
import iconMotoPlate from '../assets/pallet-warehouse-mock/tertiary/moto-plate.png'
import iconMotoLock from '../assets/pallet-warehouse-mock/tertiary/moto-lock.png'
import iconMotoCarburetor from '../assets/pallet-warehouse-mock/tertiary/moto-carburetor.png'
import iconMotoWheelPart from '../assets/pallet-warehouse-mock/tertiary/moto-wheel-part.png'
import iconMotoTailWing from '../assets/pallet-warehouse-mock/tertiary/moto-tail-wing.png'
import iconMotoWheel from '../assets/pallet-warehouse-mock/tertiary/moto-wheel.png'
import iconMotoAntifog from '../assets/pallet-warehouse-mock/tertiary/moto-antifog.png'
import iconMotoChildSeat from '../assets/pallet-warehouse-mock/tertiary/moto-child-seat.png'
import iconElecCharger from '../assets/pallet-warehouse-mock/tertiary/elec-charger.png'
import iconElecDvr from '../assets/pallet-warehouse-mock/tertiary/elec-dvr.png'
import iconElecGps from '../assets/pallet-warehouse-mock/tertiary/elec-gps.png'
import iconElecPlayer from '../assets/pallet-warehouse-mock/tertiary/elec-player.png'
import iconElecHud from '../assets/pallet-warehouse-mock/tertiary/elec-hud.png'
import iconElecReverse from '../assets/pallet-warehouse-mock/tertiary/elec-reverse.png'
import iconElecSpeaker from '../assets/pallet-warehouse-mock/tertiary/elec-speaker.png'
import iconElecSubwoofer from '../assets/pallet-warehouse-mock/tertiary/elec-subwoofer.png'
import iconElecAmplifier from '../assets/pallet-warehouse-mock/tertiary/elec-amplifier.png'
import iconElecPurifier from '../assets/pallet-warehouse-mock/tertiary/elec-purifier.png'
import iconElecHumidifier from '../assets/pallet-warehouse-mock/tertiary/elec-humidifier.png'
import iconElecFridge from '../assets/pallet-warehouse-mock/tertiary/elec-fridge.png'
import iconElecVacuum from '../assets/pallet-warehouse-mock/tertiary/elec-vacuum.png'
import iconElecInverter from '../assets/pallet-warehouse-mock/tertiary/elec-inverter.png'
import iconElecObd from '../assets/pallet-warehouse-mock/tertiary/elec-obd.png'
import iconElecAntenna from '../assets/pallet-warehouse-mock/tertiary/elec-antenna.png'
import iconElecIntercom from '../assets/pallet-warehouse-mock/tertiary/elec-intercom.png'
import iconElecOther from '../assets/pallet-warehouse-mock/tertiary/elec-other.png'
import iconLightHeadlight from '../assets/pallet-warehouse-mock/tertiary/light-headlight.png'
import iconLightTail from '../assets/pallet-warehouse-mock/tertiary/light-tail.png'
import iconLightFog from '../assets/pallet-warehouse-mock/tertiary/light-fog.png'
import iconLightDrl from '../assets/pallet-warehouse-mock/tertiary/light-drl.png'
import iconLightTurn from '../assets/pallet-warehouse-mock/tertiary/light-turn.png'
import iconLightBrake from '../assets/pallet-warehouse-mock/tertiary/light-brake.png'
import iconLightReverse from '../assets/pallet-warehouse-mock/tertiary/light-reverse.png'
import iconLightPlate from '../assets/pallet-warehouse-mock/tertiary/light-plate.png'
import iconLightDome from '../assets/pallet-warehouse-mock/tertiary/light-dome.png'
import iconLightReading from '../assets/pallet-warehouse-mock/tertiary/light-reading.png'
import iconLightTrunk from '../assets/pallet-warehouse-mock/tertiary/light-trunk.png'
import iconLightWelcome from '../assets/pallet-warehouse-mock/tertiary/light-welcome.png'
import iconLightBar from '../assets/pallet-warehouse-mock/tertiary/light-bar.png'
import iconLightLens from '../assets/pallet-warehouse-mock/tertiary/light-lens.png'
import iconLightBulb from '../assets/pallet-warehouse-mock/tertiary/light-bulb.png'
import iconLightOther from '../assets/pallet-warehouse-mock/tertiary/light-other.png'
import iconCareGun from '../assets/pallet-warehouse-mock/tertiary/care-gun.png'
import iconCareSponge from '../assets/pallet-warehouse-mock/tertiary/care-sponge.png'
import iconCareTowel from '../assets/pallet-warehouse-mock/tertiary/care-towel.png'
import iconCareWasher from '../assets/pallet-warehouse-mock/tertiary/care-washer.png'
import iconCareWax from '../assets/pallet-warehouse-mock/tertiary/care-wax.png'
import iconCareCoating from '../assets/pallet-warehouse-mock/tertiary/care-coating.png'
import iconCareInteriorCleaner from '../assets/pallet-warehouse-mock/tertiary/care-interior-cleaner.png'
import iconCareTireCleaner from '../assets/pallet-warehouse-mock/tertiary/care-tire-cleaner.png'
import iconCareEngineCleaner from '../assets/pallet-warehouse-mock/tertiary/care-engine-cleaner.png'
import iconCareGlassCleaner from '../assets/pallet-warehouse-mock/tertiary/care-glass-cleaner.png'
import iconCareFoam from '../assets/pallet-warehouse-mock/tertiary/care-foam.png'
import iconCareAcCleaner from '../assets/pallet-warehouse-mock/tertiary/care-ac-cleaner.png'
import iconCareOdor from '../assets/pallet-warehouse-mock/tertiary/care-odor.png'
import iconCarePolisher from '../assets/pallet-warehouse-mock/tertiary/care-polisher.png'
import iconCareWaxMachine from '../assets/pallet-warehouse-mock/tertiary/care-wax-machine.png'
import iconCareTireShine from '../assets/pallet-warehouse-mock/tertiary/care-tire-shine.png'
import iconCareRust from '../assets/pallet-warehouse-mock/tertiary/care-rust.png'
import iconCareOther from '../assets/pallet-warehouse-mock/tertiary/care-other.png'
import iconAvNav from '../assets/pallet-warehouse-mock/tertiary/av-nav.png'
import iconAvScreen from '../assets/pallet-warehouse-mock/tertiary/av-screen.png'
import iconAvCluster from '../assets/pallet-warehouse-mock/tertiary/av-cluster.png'
import iconAvHeadunit from '../assets/pallet-warehouse-mock/tertiary/av-headunit.png'
import iconAvSpeakerSet from '../assets/pallet-warehouse-mock/tertiary/av-speaker-set.png'
import iconAvAmp from '../assets/pallet-warehouse-mock/tertiary/av-amp.png'
import iconAvDsp from '../assets/pallet-warehouse-mock/tertiary/av-dsp.png'
import iconAvSubBox from '../assets/pallet-warehouse-mock/tertiary/av-sub-box.png'
import iconAvInstall from '../assets/pallet-warehouse-mock/tertiary/av-install.png'
import iconAvMap from '../assets/pallet-warehouse-mock/tertiary/av-map.png'
import iconAvMonitor from '../assets/pallet-warehouse-mock/tertiary/av-monitor.png'
import iconAv360 from '../assets/pallet-warehouse-mock/tertiary/av-360.png'
import iconAvCloudMirror from '../assets/pallet-warehouse-mock/tertiary/av-cloud-mirror.png'
import iconAvOther from '../assets/pallet-warehouse-mock/tertiary/av-other.png'
import iconSafetyExtinguisher from '../assets/pallet-warehouse-mock/tertiary/safety-extinguisher.png'
import iconSafetyTriangle from '../assets/pallet-warehouse-mock/tertiary/safety-triangle.png'
import iconSafetyVest from '../assets/pallet-warehouse-mock/tertiary/safety-vest.png'
import iconSafetyHammer from '../assets/pallet-warehouse-mock/tertiary/safety-hammer.png'
import iconSafetyTowRope from '../assets/pallet-warehouse-mock/tertiary/safety-tow-rope.png'
import iconSafetyCable from '../assets/pallet-warehouse-mock/tertiary/safety-cable.png'
import iconSafetyTireTool from '../assets/pallet-warehouse-mock/tertiary/safety-tire-tool.png'
import iconSafetyPump from '../assets/pallet-warehouse-mock/tertiary/safety-pump.png'
import iconSafetySpare from '../assets/pallet-warehouse-mock/tertiary/safety-spare.png'
import iconSafetyJumpStarter from '../assets/pallet-warehouse-mock/tertiary/safety-jump-starter.png'
import iconSafetyFirstaid from '../assets/pallet-warehouse-mock/tertiary/safety-firstaid.png'
import iconSafetyTape from '../assets/pallet-warehouse-mock/tertiary/safety-tape.png'
import iconSafetyChain from '../assets/pallet-warehouse-mock/tertiary/safety-chain.png'
import iconSafetyRoofBox from '../assets/pallet-warehouse-mock/tertiary/safety-roof-box.png'
import iconSafetyWaterTank from '../assets/pallet-warehouse-mock/tertiary/safety-water-tank.png'
import iconSafetyUmbrella from '../assets/pallet-warehouse-mock/tertiary/safety-umbrella.png'
import iconSafetyEscape from '../assets/pallet-warehouse-mock/tertiary/safety-escape.png'
import iconSafetyOther from '../assets/pallet-warehouse-mock/tertiary/safety-other.png'
import iconCushionFullMat from '../assets/pallet-warehouse-mock/tertiary/cushion-full-mat.png'
import iconCushionTrunkMat from '../assets/pallet-warehouse-mock/tertiary/cushion-trunk-mat.png'
import iconCushionSingleMat from '../assets/pallet-warehouse-mock/tertiary/cushion-single-mat.png'
import iconCushionCushion from '../assets/pallet-warehouse-mock/tertiary/cushion-cushion.png'
import iconCushionCover from '../assets/pallet-warehouse-mock/tertiary/cushion-cover.png'
import iconCushionMassage from '../assets/pallet-warehouse-mock/tertiary/cushion-massage.png'
import iconCushionSummer from '../assets/pallet-warehouse-mock/tertiary/cushion-summer.png'
import iconCushionWinter from '../assets/pallet-warehouse-mock/tertiary/cushion-winter.png'
import iconCushionLeather from '../assets/pallet-warehouse-mock/tertiary/cushion-leather.png'
import iconCushionFabric from '../assets/pallet-warehouse-mock/tertiary/cushion-fabric.png'
import iconCushionLeatherSet from '../assets/pallet-warehouse-mock/tertiary/cushion-leather-set.png'
import iconCushionSilkLoop from '../assets/pallet-warehouse-mock/tertiary/cushion-silk-loop.png'
import iconCushionRubber from '../assets/pallet-warehouse-mock/tertiary/cushion-rubber.png'
import iconCushionTrunkBox from '../assets/pallet-warehouse-mock/tertiary/cushion-trunk-box.png'
import iconCushionKids from '../assets/pallet-warehouse-mock/tertiary/cushion-kids.png'
import iconCushionOther from '../assets/pallet-warehouse-mock/tertiary/cushion-other.png'
import iconEvBicycle from '../assets/pallet-warehouse-mock/tertiary/ev-bicycle.png'
import iconEvMotorcycle from '../assets/pallet-warehouse-mock/tertiary/ev-motorcycle.png'
import iconEvTricycle from '../assets/pallet-warehouse-mock/tertiary/ev-tricycle.png'
import iconEvBalance from '../assets/pallet-warehouse-mock/tertiary/ev-balance.png'
import iconEvSkateboard from '../assets/pallet-warehouse-mock/tertiary/ev-skateboard.png'
import iconEvMobility from '../assets/pallet-warehouse-mock/tertiary/ev-mobility.png'
import iconEvSightseeing from '../assets/pallet-warehouse-mock/tertiary/ev-sightseeing.png'
import iconEvPatrol from '../assets/pallet-warehouse-mock/tertiary/ev-patrol.png'
import iconEvBattery from '../assets/pallet-warehouse-mock/tertiary/ev-battery.png'
import iconEvMotor from '../assets/pallet-warehouse-mock/tertiary/ev-motor.png'
import iconEvController from '../assets/pallet-warehouse-mock/tertiary/ev-controller.png'
import iconEvCharger from '../assets/pallet-warehouse-mock/tertiary/ev-charger.png'
import iconEvTire from '../assets/pallet-warehouse-mock/tertiary/ev-tire.png'
import iconEvLock from '../assets/pallet-warehouse-mock/tertiary/ev-lock.png'
import iconEvFrame from '../assets/pallet-warehouse-mock/tertiary/ev-frame.png'
import iconEvOther from '../assets/pallet-warehouse-mock/tertiary/ev-other.png'
import iconRefitAmbient from '../assets/pallet-warehouse-mock/tertiary/refit-ambient.png'
import iconRefitSeat from '../assets/pallet-warehouse-mock/tertiary/refit-seat.png'
import iconRefitWrap from '../assets/pallet-warehouse-mock/tertiary/refit-wrap.png'
import iconRefitCarbon from '../assets/pallet-warehouse-mock/tertiary/refit-carbon.png'
import iconRefitPedal from '../assets/pallet-warehouse-mock/tertiary/refit-pedal.png'
import iconRefitThrottle from '../assets/pallet-warehouse-mock/tertiary/refit-throttle.png'
import iconRefitExhaustTip from '../assets/pallet-warehouse-mock/tertiary/refit-exhaust-tip.png'
import iconRefitSoundproof from '../assets/pallet-warehouse-mock/tertiary/refit-soundproof.png'
import iconRefitFloorLeather from '../assets/pallet-warehouse-mock/tertiary/refit-floor-leather.png'
import iconRefitCeiling from '../assets/pallet-warehouse-mock/tertiary/refit-ceiling.png'
import iconRefitDoorLeather from '../assets/pallet-warehouse-mock/tertiary/refit-door-leather.png'
import iconRefitDash from '../assets/pallet-warehouse-mock/tertiary/refit-dash.png'
import iconRefitKnob from '../assets/pallet-warehouse-mock/tertiary/refit-knob.png'
import iconRefitHandbrake from '../assets/pallet-warehouse-mock/tertiary/refit-handbrake.png'
import iconRefitWheel from '../assets/pallet-warehouse-mock/tertiary/refit-wheel.png'
import iconRefitOther from '../assets/pallet-warehouse-mock/tertiary/refit-other.png'
import iconPartEngine from '../assets/pallet-warehouse-mock/tertiary/part-engine.png'
import iconPartBlock from '../assets/pallet-warehouse-mock/tertiary/part-block.png'
import iconPartHead from '../assets/pallet-warehouse-mock/tertiary/part-head.png'
import iconPartCrankshaft from '../assets/pallet-warehouse-mock/tertiary/part-crankshaft.png'
import iconPartCamshaft from '../assets/pallet-warehouse-mock/tertiary/part-camshaft.png'
import iconPartPiston from '../assets/pallet-warehouse-mock/tertiary/part-piston.png'
import iconPartTiming from '../assets/pallet-warehouse-mock/tertiary/part-timing.png'
import iconPartWaterPump from '../assets/pallet-warehouse-mock/tertiary/part-water-pump.png'
import iconPartOilPump from '../assets/pallet-warehouse-mock/tertiary/part-oil-pump.png'
import iconPartTurbo from '../assets/pallet-warehouse-mock/tertiary/part-turbo.png'
import iconPartIntercooler from '../assets/pallet-warehouse-mock/tertiary/part-intercooler.png'
import iconPartRadiator from '../assets/pallet-warehouse-mock/tertiary/part-radiator.png'
import iconPartFan from '../assets/pallet-warehouse-mock/tertiary/part-fan.png'
import iconPartClutch from '../assets/pallet-warehouse-mock/tertiary/part-clutch.png'
import iconPartGearbox from '../assets/pallet-warehouse-mock/tertiary/part-gearbox.png'
import iconPartDriveshaft from '../assets/pallet-warehouse-mock/tertiary/part-driveshaft.png'
import iconPartAxle from '../assets/pallet-warehouse-mock/tertiary/part-axle.png'
import iconPartJoint from '../assets/pallet-warehouse-mock/tertiary/part-joint.png'
import iconPartBrakePad from '../assets/pallet-warehouse-mock/tertiary/part-brake-pad.png'
import iconPartBrakeDisc from '../assets/pallet-warehouse-mock/tertiary/part-brake-disc.png'
import iconPartCaliper from '../assets/pallet-warehouse-mock/tertiary/part-caliper.png'
import iconPartShock from '../assets/pallet-warehouse-mock/tertiary/part-shock.png'
import iconPartArm from '../assets/pallet-warehouse-mock/tertiary/part-arm.png'
import iconPartOther from '../assets/pallet-warehouse-mock/tertiary/part-other.png'
import iconVehicleGasoline from '../assets/pallet-warehouse-mock/tertiary/vehicle-gasoline.png'
import iconVehicleDiesel from '../assets/pallet-warehouse-mock/tertiary/vehicle-diesel.png'
import iconVehicleEv from '../assets/pallet-warehouse-mock/tertiary/vehicle-ev.png'
import iconVehicleSuv from '../assets/pallet-warehouse-mock/tertiary/vehicle-suv.png'
import iconVehicleMpv from '../assets/pallet-warehouse-mock/tertiary/vehicle-mpv.png'
import iconVehiclePickup from '../assets/pallet-warehouse-mock/tertiary/vehicle-pickup.png'
import iconVehicleMiniTruck from '../assets/pallet-warehouse-mock/tertiary/vehicle-mini-truck.png'
import iconVehicleLightTruck from '../assets/pallet-warehouse-mock/tertiary/vehicle-light-truck.png'
import iconVehicleTruck from '../assets/pallet-warehouse-mock/tertiary/vehicle-truck.png'
import iconVehicleBus from '../assets/pallet-warehouse-mock/tertiary/vehicle-bus.png'
import iconVehicleSpecial from '../assets/pallet-warehouse-mock/tertiary/vehicle-special.png'
import iconVehicleOther from '../assets/pallet-warehouse-mock/tertiary/vehicle-other.png'
// 汽摩及配件三级类目新增图标（qm- 前缀）；语义命中者直接复用上方已有资产变量
import iconQmOilPump from '../assets/pallet-warehouse-mock/tertiary/qm-oil-pump.png'
import iconQmEngineOther from '../assets/pallet-warehouse-mock/tertiary/qm-engine-other.png'
import iconQmAirFilter from '../assets/pallet-warehouse-mock/tertiary/qm-air-filter.png'
import iconQmCylinder from '../assets/pallet-warehouse-mock/tertiary/qm-cylinder.png'
import iconQmOilFilter from '../assets/pallet-warehouse-mock/tertiary/qm-oil-filter.png'
import iconQmDieselFilter from '../assets/pallet-warehouse-mock/tertiary/qm-diesel-filter.png'
import iconQmValveParts from '../assets/pallet-warehouse-mock/tertiary/qm-valve-parts.png'
import iconQmStarter from '../assets/pallet-warehouse-mock/tertiary/qm-starter.png'
import iconQmCatalyst from '../assets/pallet-warehouse-mock/tertiary/qm-catalyst.png'
import iconQmTensioner from '../assets/pallet-warehouse-mock/tertiary/qm-tensioner.png'
import iconQmIntakePipe from '../assets/pallet-warehouse-mock/tertiary/qm-intake-pipe.png'
import iconQmCabinFilter from '../assets/pallet-warehouse-mock/tertiary/qm-cabin-filter.png'
import iconQmOilLine from '../assets/pallet-warehouse-mock/tertiary/qm-oil-line.png'
import iconQmIntakeManifold from '../assets/pallet-warehouse-mock/tertiary/qm-intake-manifold.png'
import iconQmEvGrip from '../assets/pallet-warehouse-mock/tertiary/qm-ev-grip.png'
import iconQmEvMeter from '../assets/pallet-warehouse-mock/tertiary/qm-ev-meter.png'
import iconQmCluster from '../assets/pallet-warehouse-mock/tertiary/qm-cluster.png'
import iconQmSpeedometer from '../assets/pallet-warehouse-mock/tertiary/qm-speedometer.png'
import iconQmTachometer from '../assets/pallet-warehouse-mock/tertiary/qm-tachometer.png'
import iconQmFuelGauge from '../assets/pallet-warehouse-mock/tertiary/qm-fuel-gauge.png'
import iconQmTempGauge from '../assets/pallet-warehouse-mock/tertiary/qm-temp-gauge.png'
import iconQmOilGauge from '../assets/pallet-warehouse-mock/tertiary/qm-oil-gauge.png'
import iconQmVoltGauge from '../assets/pallet-warehouse-mock/tertiary/qm-volt-gauge.png'
import iconQmMeterOther from '../assets/pallet-warehouse-mock/tertiary/qm-meter-other.png'
import iconQmAlternator from '../assets/pallet-warehouse-mock/tertiary/qm-alternator.png'
import iconQmIgnitionCoil from '../assets/pallet-warehouse-mock/tertiary/qm-ignition-coil.png'
import iconQmSparkPlug from '../assets/pallet-warehouse-mock/tertiary/qm-spark-plug.png'
import iconQmGlowPlug from '../assets/pallet-warehouse-mock/tertiary/qm-glow-plug.png'
import iconQmIgnitionModule from '../assets/pallet-warehouse-mock/tertiary/qm-ignition-module.png'
import iconQmDistributor from '../assets/pallet-warehouse-mock/tertiary/qm-distributor.png'
import iconQmPowerOther from '../assets/pallet-warehouse-mock/tertiary/qm-power-other.png'
import iconQmThermostat from '../assets/pallet-warehouse-mock/tertiary/qm-thermostat.png'
import iconQmRadiatorHose from '../assets/pallet-warehouse-mock/tertiary/qm-radiator-hose.png'
import iconQmExpansionTank from '../assets/pallet-warehouse-mock/tertiary/qm-expansion-tank.png'
import iconQmCoolingOther from '../assets/pallet-warehouse-mock/tertiary/qm-cooling-other.png'
import iconQmWheelHub from '../assets/pallet-warehouse-mock/tertiary/qm-wheel-hub.png'
import iconQmSwayBar from '../assets/pallet-warehouse-mock/tertiary/qm-sway-bar.png'
import iconQmBallJoint from '../assets/pallet-warehouse-mock/tertiary/qm-ball-joint.png'
import iconQmRunningOther from '../assets/pallet-warehouse-mock/tertiary/qm-running-other.png'
import iconQmBrakeMaster from '../assets/pallet-warehouse-mock/tertiary/qm-brake-master.png'
import iconQmBrakeWheel from '../assets/pallet-warehouse-mock/tertiary/qm-brake-wheel.png'
import iconQmBrakeHose from '../assets/pallet-warehouse-mock/tertiary/qm-brake-hose.png'
import iconQmAbs from '../assets/pallet-warehouse-mock/tertiary/qm-abs.png'
import iconQmParkingBrake from '../assets/pallet-warehouse-mock/tertiary/qm-parking-brake.png'
import iconQmBrakeBooster from '../assets/pallet-warehouse-mock/tertiary/qm-brake-booster.png'
import iconQmBrakeOther from '../assets/pallet-warehouse-mock/tertiary/qm-brake-other.png'
import iconQmCvJoint from '../assets/pallet-warehouse-mock/tertiary/qm-cv-joint.png'
import iconQmFlywheel from '../assets/pallet-warehouse-mock/tertiary/qm-flywheel.png'
import iconQmShiftCable from '../assets/pallet-warehouse-mock/tertiary/qm-shift-cable.png'
import iconQmTorqueConverter from '../assets/pallet-warehouse-mock/tertiary/qm-torque-converter.png'
import iconQmSynchronizer from '../assets/pallet-warehouse-mock/tertiary/qm-synchronizer.png'
import iconQmChainBelt from '../assets/pallet-warehouse-mock/tertiary/qm-chain-belt.png'
import iconQmTransOther from '../assets/pallet-warehouse-mock/tertiary/qm-trans-other.png'
import iconQmSteeringRack from '../assets/pallet-warehouse-mock/tertiary/qm-steering-rack.png'
import iconQmTieRod from '../assets/pallet-warehouse-mock/tertiary/qm-tie-rod.png'
import iconQmSteeringColumn from '../assets/pallet-warehouse-mock/tertiary/qm-steering-column.png'
import iconQmSteeringPump from '../assets/pallet-warehouse-mock/tertiary/qm-steering-pump.png'
import iconQmSteeringDamper from '../assets/pallet-warehouse-mock/tertiary/qm-steering-damper.png'
import iconQmKnuckle from '../assets/pallet-warehouse-mock/tertiary/qm-knuckle.png'
import iconQmSteeringOther from '../assets/pallet-warehouse-mock/tertiary/qm-steering-other.png'
import iconQmCtrlBrushless from '../assets/pallet-warehouse-mock/tertiary/qm-ctrl-brushless.png'
import iconQmCtrlBrushed from '../assets/pallet-warehouse-mock/tertiary/qm-ctrl-brushed.png'
import iconQmCtrlHarness from '../assets/pallet-warehouse-mock/tertiary/qm-ctrl-harness.png'
import iconQmCtrlHeatsink from '../assets/pallet-warehouse-mock/tertiary/qm-ctrl-heatsink.png'
import iconQmCtrlOther from '../assets/pallet-warehouse-mock/tertiary/qm-ctrl-other.png'
import iconQmMotoWhole from '../assets/pallet-warehouse-mock/tertiary/qm-moto-whole.png'
import iconQmCoach from '../assets/pallet-warehouse-mock/tertiary/qm-coach.png'
import iconQmSemitrailer from '../assets/pallet-warehouse-mock/tertiary/qm-semitrailer.png'
import iconQmDumpTruck from '../assets/pallet-warehouse-mock/tertiary/qm-dump-truck.png'
import iconQmMfgLine from '../assets/pallet-warehouse-mock/tertiary/qm-mfg-line.png'
import iconQmMfgMachine from '../assets/pallet-warehouse-mock/tertiary/qm-mfg-machine.png'
import iconQmMfgWeld from '../assets/pallet-warehouse-mock/tertiary/qm-mfg-weld.png'
import iconQmMfgPaint from '../assets/pallet-warehouse-mock/tertiary/qm-mfg-paint.png'
import iconQmMfgTest from '../assets/pallet-warehouse-mock/tertiary/qm-mfg-test.png'
import iconQmMfgMold from '../assets/pallet-warehouse-mock/tertiary/qm-mfg-mold.png'
import iconQmMfgTire from '../assets/pallet-warehouse-mock/tertiary/qm-mfg-tire.png'
import iconQmMfgOther from '../assets/pallet-warehouse-mock/tertiary/qm-mfg-other.png'
import iconQmRepairLift from '../assets/pallet-warehouse-mock/tertiary/qm-repair-lift.png'
import iconQmRepairBalancer from '../assets/pallet-warehouse-mock/tertiary/qm-repair-balancer.png'
import iconQmRepairChanger from '../assets/pallet-warehouse-mock/tertiary/qm-repair-changer.png'
import iconQmRepairAligner from '../assets/pallet-warehouse-mock/tertiary/qm-repair-aligner.png'
import iconQmRepairBody from '../assets/pallet-warehouse-mock/tertiary/qm-repair-body.png'
import iconQmRepairPaintBooth from '../assets/pallet-warehouse-mock/tertiary/qm-repair-paint-booth.png'
import iconQmRepairTools from '../assets/pallet-warehouse-mock/tertiary/qm-repair-tools.png'
import iconQmRepairJack from '../assets/pallet-warehouse-mock/tertiary/qm-repair-jack.png'
import iconQmRepairOther from '../assets/pallet-warehouse-mock/tertiary/qm-repair-other.png'
import iconQmSpecialFire from '../assets/pallet-warehouse-mock/tertiary/qm-special-fire.png'
import iconQmSpecialAmbulance from '../assets/pallet-warehouse-mock/tertiary/qm-special-ambulance.png'
import iconQmSpecialPolice from '../assets/pallet-warehouse-mock/tertiary/qm-special-police.png'
import iconQmSpecialEngineering from '../assets/pallet-warehouse-mock/tertiary/qm-special-engineering.png'
import iconQmSpecialSanitation from '../assets/pallet-warehouse-mock/tertiary/qm-special-sanitation.png'
import iconQmSpecialRefrigerated from '../assets/pallet-warehouse-mock/tertiary/qm-special-refrigerated.png'
import iconQmSpecialOther from '../assets/pallet-warehouse-mock/tertiary/qm-special-other.png'
import iconQmPassengerCoupe from '../assets/pallet-warehouse-mock/tertiary/qm-passenger-coupe.png'
import iconQmFuelDispenser from '../assets/pallet-warehouse-mock/tertiary/qm-fuel-dispenser.png'
import iconQmFuelTank from '../assets/pallet-warehouse-mock/tertiary/qm-fuel-tank.png'
import iconQmFuelPump from '../assets/pallet-warehouse-mock/tertiary/qm-fuel-pump.png'
import iconQmFuelNozzle from '../assets/pallet-warehouse-mock/tertiary/qm-fuel-nozzle.png'
import iconQmFuelGaugeLevel from '../assets/pallet-warehouse-mock/tertiary/qm-fuel-gauge-level.png'
import iconQmFuelVapor from '../assets/pallet-warehouse-mock/tertiary/qm-fuel-vapor.png'
import iconQmFuelSign from '../assets/pallet-warehouse-mock/tertiary/qm-fuel-sign.png'
import iconQmFuelOther from '../assets/pallet-warehouse-mock/tertiary/qm-fuel-other.png'
import iconQmCoopProject from '../assets/pallet-warehouse-mock/tertiary/qm-coop-project.png'
import iconQmCoopTech from '../assets/pallet-warehouse-mock/tertiary/qm-coop-tech.png'
import iconQmCoopJoint from '../assets/pallet-warehouse-mock/tertiary/qm-coop-joint.png'
import iconQmCoopOther from '../assets/pallet-warehouse-mock/tertiary/qm-coop-other.png'
import iconQmParkBarrier from '../assets/pallet-warehouse-mock/tertiary/qm-park-barrier.png'
import iconQmParkLock from '../assets/pallet-warehouse-mock/tertiary/qm-park-lock.png'
import iconQmParkGuide from '../assets/pallet-warehouse-mock/tertiary/qm-park-guide.png'
import iconQmParkCharger from '../assets/pallet-warehouse-mock/tertiary/qm-park-charger.png'
import iconQmParkShade from '../assets/pallet-warehouse-mock/tertiary/qm-park-shade.png'
import iconQmParkMark from '../assets/pallet-warehouse-mock/tertiary/qm-park-mark.png'
import iconQmParkCamera from '../assets/pallet-warehouse-mock/tertiary/qm-park-camera.png'
import iconQmParkOther from '../assets/pallet-warehouse-mock/tertiary/qm-park-other.png'
import iconQmAgent from '../assets/pallet-warehouse-mock/tertiary/qm-agent.png'
import iconQmAgentRegion from '../assets/pallet-warehouse-mock/tertiary/qm-agent-region.png'
import iconQmAgentExclusive from '../assets/pallet-warehouse-mock/tertiary/qm-agent-exclusive.png'
import iconQmAgentOther from '../assets/pallet-warehouse-mock/tertiary/qm-agent-other.png'
// 居家日用品三级类目新增图标（home- 前缀）；语义命中者复用已有资产变量（雨伞/烟灰缸/温度计/毛巾）
import iconHomeOther from '../assets/pallet-warehouse-mock/tertiary/home-other.png'
import iconHomeFridgeMagnet from '../assets/pallet-warehouse-mock/tertiary/home-fridge-magnet.png'
import iconHomeSewing from '../assets/pallet-warehouse-mock/tertiary/home-sewing.png'
import iconHomeDisposableOther from '../assets/pallet-warehouse-mock/tertiary/home-disposable-other.png'
import iconHomeEyeMask from '../assets/pallet-warehouse-mock/tertiary/home-eye-mask.png'
import iconHomeDisposableUnderwear from '../assets/pallet-warehouse-mock/tertiary/home-disposable-underwear.png'
import iconHomeFan from '../assets/pallet-warehouse-mock/tertiary/home-fan.png'
import iconHomeScissors from '../assets/pallet-warehouse-mock/tertiary/home-scissors.png'
import iconHomeShoeBrush from '../assets/pallet-warehouse-mock/tertiary/home-shoe-brush.png'
import iconHomeDisposableSheet from '../assets/pallet-warehouse-mock/tertiary/home-disposable-sheet.png'
import iconHomeLadder from '../assets/pallet-warehouse-mock/tertiary/home-ladder.png'
import iconHomeAntiSnore from '../assets/pallet-warehouse-mock/tertiary/home-anti-snore.png'
import iconHomeOvenGloves from '../assets/pallet-warehouse-mock/tertiary/home-oven-gloves.png'
import iconHomeBreastPump from '../assets/pallet-warehouse-mock/tertiary/home-breast-pump.png'
import iconHomeShoeCovers from '../assets/pallet-warehouse-mock/tertiary/home-shoe-covers.png'
import iconHomeHandheldFan from '../assets/pallet-warehouse-mock/tertiary/home-handheld-fan.png'
import iconHomeIcePad from '../assets/pallet-warehouse-mock/tertiary/home-ice-pad.png'
import iconHomeRaincoat from '../assets/pallet-warehouse-mock/tertiary/home-raincoat.png'
import iconHomeSunUmbrella from '../assets/pallet-warehouse-mock/tertiary/home-sun-umbrella.png'
import iconHomeWindshieldBoard from '../assets/pallet-warehouse-mock/tertiary/home-windshield-board.png'
import iconHomeCanopy from '../assets/pallet-warehouse-mock/tertiary/home-canopy.png'
import iconHomeUmbrellaParts from '../assets/pallet-warehouse-mock/tertiary/home-umbrella-parts.png'
import iconHomeRainCover from '../assets/pallet-warehouse-mock/tertiary/home-rain-cover.png'
import iconHomeRainOther from '../assets/pallet-warehouse-mock/tertiary/home-rain-other.png'
import iconHomeLighter from '../assets/pallet-warehouse-mock/tertiary/home-lighter.png'
import iconHomeCigaretteCase from '../assets/pallet-warehouse-mock/tertiary/home-cigarette-case.png'
import iconHomeCigaretteHolder from '../assets/pallet-warehouse-mock/tertiary/home-cigarette-holder.png'
import iconHomeTorchLighter from '../assets/pallet-warehouse-mock/tertiary/home-torch-lighter.png'
import iconHomeFlint from '../assets/pallet-warehouse-mock/tertiary/home-flint.png'
import iconHomeQuitSmoking from '../assets/pallet-warehouse-mock/tertiary/home-quit-smoking.png'
import iconHomeSmokeOther from '../assets/pallet-warehouse-mock/tertiary/home-smoke-other.png'
import iconHomeHotelAmenity from '../assets/pallet-warehouse-mock/tertiary/home-hotel-amenity.png'
import iconHomeHotelSlippers from '../assets/pallet-warehouse-mock/tertiary/home-hotel-slippers.png'
import iconHomeHotelBedding from '../assets/pallet-warehouse-mock/tertiary/home-hotel-bedding.png'
import iconHomeHotelCup from '../assets/pallet-warehouse-mock/tertiary/home-hotel-cup.png'
import iconHomeHotelSign from '../assets/pallet-warehouse-mock/tertiary/home-hotel-sign.png'
import iconHomeHotelAppliance from '../assets/pallet-warehouse-mock/tertiary/home-hotel-appliance.png'
import iconHomeHotelOther from '../assets/pallet-warehouse-mock/tertiary/home-hotel-other.png'
import iconHomeKitchenScale from '../assets/pallet-warehouse-mock/tertiary/home-kitchen-scale.png'
import iconHomeBodyScale from '../assets/pallet-warehouse-mock/tertiary/home-body-scale.png'
import iconHomeLuggageScale from '../assets/pallet-warehouse-mock/tertiary/home-luggage-scale.png'
import iconHomePocketScale from '../assets/pallet-warehouse-mock/tertiary/home-pocket-scale.png'
import iconHomePlatformScale from '../assets/pallet-warehouse-mock/tertiary/home-platform-scale.png'
import iconHomeHangingScale from '../assets/pallet-warehouse-mock/tertiary/home-hanging-scale.png'
import iconHomeFloorScale from '../assets/pallet-warehouse-mock/tertiary/home-floor-scale.png'
import iconHomeScaleOther from '../assets/pallet-warehouse-mock/tertiary/home-scale-other.png'
import iconHomeHeatPatch from '../assets/pallet-warehouse-mock/tertiary/home-heat-patch.png'
import iconHomeHotWaterBag from '../assets/pallet-warehouse-mock/tertiary/home-hot-water-bag.png'
import iconHomeHandStove from '../assets/pallet-warehouse-mock/tertiary/home-hand-stove.png'
import iconHomeHandWarmer from '../assets/pallet-warehouse-mock/tertiary/home-hand-warmer.png'
import iconHomeElectricBlanket from '../assets/pallet-warehouse-mock/tertiary/home-electric-blanket.png'
import iconHomeWarmEarmuff from '../assets/pallet-warehouse-mock/tertiary/home-warm-earmuff.png'
import iconHomeFootWarmer from '../assets/pallet-warehouse-mock/tertiary/home-foot-warmer.png'
import iconHomeWarmOther from '../assets/pallet-warehouse-mock/tertiary/home-warm-other.png'
import iconHomeUsbFan from '../assets/pallet-warehouse-mock/tertiary/home-usb-fan.png'
import iconHomeUsbHumidifier from '../assets/pallet-warehouse-mock/tertiary/home-usb-humidifier.png'
import iconHomeUsbCoaster from '../assets/pallet-warehouse-mock/tertiary/home-usb-coaster.png'
import iconHomeUsbNightLight from '../assets/pallet-warehouse-mock/tertiary/home-usb-night-light.png'
import iconHomeUsbVacuum from '../assets/pallet-warehouse-mock/tertiary/home-usb-vacuum.png'
import iconHomeUsbMassager from '../assets/pallet-warehouse-mock/tertiary/home-usb-massager.png'
import iconHomeUsbCooler from '../assets/pallet-warehouse-mock/tertiary/home-usb-cooler.png'
import iconHomeUsbOther from '../assets/pallet-warehouse-mock/tertiary/home-usb-other.png'
import iconHomeStorageBox from '../assets/pallet-warehouse-mock/tertiary/home-storage-box.png'
import iconHomeStorageBasket from '../assets/pallet-warehouse-mock/tertiary/home-storage-basket.png'
import iconHomeDeskOrganizer from '../assets/pallet-warehouse-mock/tertiary/home-desk-organizer.png'
import iconHomeKnifeSet from '../assets/pallet-warehouse-mock/tertiary/home-knife-set.png'
// 五金、工具三级类目新增图标（hw- 前缀）；语义命中者复用已有资产变量（含 hw-misc 共用“其他X”类）
import iconHwMisc from '../assets/pallet-warehouse-mock/tertiary/hw-misc.png'
import iconHwScrew from '../assets/pallet-warehouse-mock/tertiary/hw-screw.png'
import iconHwNut from '../assets/pallet-warehouse-mock/tertiary/hw-nut.png'
import iconHwBolt from '../assets/pallet-warehouse-mock/tertiary/hw-bolt.png'
import iconHwWasher from '../assets/pallet-warehouse-mock/tertiary/hw-washer.png'
import iconHwRivet from '../assets/pallet-warehouse-mock/tertiary/hw-rivet.png'
import iconHwPinKey from '../assets/pallet-warehouse-mock/tertiary/hw-pin-key.png'
import iconHwFastenerOther from '../assets/pallet-warehouse-mock/tertiary/hw-fastener-other.png'
import iconHwStandoff from '../assets/pallet-warehouse-mock/tertiary/hw-standoff.png'
import iconHwComboConnect from '../assets/pallet-warehouse-mock/tertiary/hw-combo-connect.png'
import iconHwCirclip from '../assets/pallet-warehouse-mock/tertiary/hw-circlip.png'
import iconHwAdNail from '../assets/pallet-warehouse-mock/tertiary/hw-ad-nail.png'
import iconHwPowerAccessory from '../assets/pallet-warehouse-mock/tertiary/hw-power-accessory.png'
import iconHwDrill from '../assets/pallet-warehouse-mock/tertiary/hw-drill.png'
import iconHwElectricScrewdriver from '../assets/pallet-warehouse-mock/tertiary/hw-electric-screwdriver.png'
import iconHwBlower from '../assets/pallet-warehouse-mock/tertiary/hw-blower.png'
import iconHwGrinder from '../assets/pallet-warehouse-mock/tertiary/hw-grinder.png'
import iconHwHeatGun from '../assets/pallet-warehouse-mock/tertiary/hw-heat-gun.png'
import iconHwGardenScissors from '../assets/pallet-warehouse-mock/tertiary/hw-garden-scissors.png'
import iconHwPruningSaw from '../assets/pallet-warehouse-mock/tertiary/hw-pruning-saw.png'
import iconHwWatering from '../assets/pallet-warehouse-mock/tertiary/hw-watering.png'
import iconHwGardenSprayer from '../assets/pallet-warehouse-mock/tertiary/hw-garden-sprayer.png'
import iconHwMowerParts from '../assets/pallet-warehouse-mock/tertiary/hw-mower-parts.png'
import iconHwGreenhouse from '../assets/pallet-warehouse-mock/tertiary/hw-greenhouse.png'
import iconHwGardenHand from '../assets/pallet-warehouse-mock/tertiary/hw-garden-hand.png'
import iconHwBall from '../assets/pallet-warehouse-mock/tertiary/hw-ball.png'
import iconHwHandle from '../assets/pallet-warehouse-mock/tertiary/hw-handle.png'
import iconHwHook from '../assets/pallet-warehouse-mock/tertiary/hw-hook.png'
import iconHwBuckle from '../assets/pallet-warehouse-mock/tertiary/hw-buckle.png'
import iconHwChain from '../assets/pallet-warehouse-mock/tertiary/hw-chain.png'
import iconHwCaster from '../assets/pallet-warehouse-mock/tertiary/hw-caster.png'
import iconHwStepLadder from '../assets/pallet-warehouse-mock/tertiary/hw-step-ladder.png'
import iconHwGreaseGun from '../assets/pallet-warehouse-mock/tertiary/hw-grease-gun.png'
import iconHwOilGun from '../assets/pallet-warehouse-mock/tertiary/hw-oil-gun.png'
import iconHwRepairKit from '../assets/pallet-warehouse-mock/tertiary/hw-repair-kit.png'
import iconHwPuller from '../assets/pallet-warehouse-mock/tertiary/hw-puller.png'
import iconHwTapDie from '../assets/pallet-warehouse-mock/tertiary/hw-tap-die.png'
import iconHwInspectMirror from '../assets/pallet-warehouse-mock/tertiary/hw-inspect-mirror.png'
import iconHwMaintenanceSet from '../assets/pallet-warehouse-mock/tertiary/hw-maintenance-set.png'
import iconHwGrindingWheel from '../assets/pallet-warehouse-mock/tertiary/hw-grinding-wheel.png'
import iconHwCuttingDisc from '../assets/pallet-warehouse-mock/tertiary/hw-cutting-disc.png'
import iconHwSandpaper from '../assets/pallet-warehouse-mock/tertiary/hw-sandpaper.png'
import iconHwAbrasiveBelt from '../assets/pallet-warehouse-mock/tertiary/hw-abrasive-belt.png'
import iconHwFlapDisc from '../assets/pallet-warehouse-mock/tertiary/hw-flap-disc.png'
import iconHwPolishWheel from '../assets/pallet-warehouse-mock/tertiary/hw-polish-wheel.png'
import iconHwDiamondTools from '../assets/pallet-warehouse-mock/tertiary/hw-diamond-tools.png'
import iconHwToolSetHome from '../assets/pallet-warehouse-mock/tertiary/hw-tool-set-home.png'
import iconHwToolSetAuto from '../assets/pallet-warehouse-mock/tertiary/hw-tool-set-auto.png'
import iconHwSocketSet from '../assets/pallet-warehouse-mock/tertiary/hw-socket-set.png'
import iconHwScrewdriverSet from '../assets/pallet-warehouse-mock/tertiary/hw-screwdriver-set.png'
import iconHwPlierSet from '../assets/pallet-warehouse-mock/tertiary/hw-plier-set.png'
import iconHwWrenchSet from '../assets/pallet-warehouse-mock/tertiary/hw-wrench-set.png'
import iconHwToolbox from '../assets/pallet-warehouse-mock/tertiary/hw-toolbox.png'
import iconHwWrenchAdjustable from '../assets/pallet-warehouse-mock/tertiary/hw-wrench-adjustable.png'
import iconHwWrenchDouble from '../assets/pallet-warehouse-mock/tertiary/hw-wrench-double.png'
import iconHwWrenchSocket from '../assets/pallet-warehouse-mock/tertiary/hw-wrench-socket.png'
import iconHwWrenchTorque from '../assets/pallet-warehouse-mock/tertiary/hw-wrench-torque.png'
import iconHwWrenchHex from '../assets/pallet-warehouse-mock/tertiary/hw-wrench-hex.png'
import iconHwWrenchPipe from '../assets/pallet-warehouse-mock/tertiary/hw-wrench-pipe.png'
import iconHwWrenchSpecial from '../assets/pallet-warehouse-mock/tertiary/hw-wrench-special.png'
import iconHwHammer from '../assets/pallet-warehouse-mock/tertiary/hw-hammer.png'
import iconHwAxe from '../assets/pallet-warehouse-mock/tertiary/hw-axe.png'
import iconHwScrewdriver from '../assets/pallet-warehouse-mock/tertiary/hw-screwdriver.png'
import iconHwFile from '../assets/pallet-warehouse-mock/tertiary/hw-file.png'
import iconHwHandsaw from '../assets/pallet-warehouse-mock/tertiary/hw-handsaw.png'
import iconHwChisel from '../assets/pallet-warehouse-mock/tertiary/hw-chisel.png'
import iconHwHandSpecial from '../assets/pallet-warehouse-mock/tertiary/hw-hand-special.png'
import iconHwDrillBit from '../assets/pallet-warehouse-mock/tertiary/hw-drill-bit.png'
import iconHwGrindingHead from '../assets/pallet-warehouse-mock/tertiary/hw-grinding-head.png'
import iconHwCutterBlade from '../assets/pallet-warehouse-mock/tertiary/hw-cutter-blade.png'
import iconHwCarbonBrush from '../assets/pallet-warehouse-mock/tertiary/hw-carbon-brush.png'
import iconHwEngravingBit from '../assets/pallet-warehouse-mock/tertiary/hw-engraving-bit.png'
import iconHwPlierWire from '../assets/pallet-warehouse-mock/tertiary/hw-plier-wire.png'
import iconHwPlierNeedle from '../assets/pallet-warehouse-mock/tertiary/hw-plier-needle.png'
import iconHwPlierDiagonal from '../assets/pallet-warehouse-mock/tertiary/hw-plier-diagonal.png'
import iconHwPlierFlat from '../assets/pallet-warehouse-mock/tertiary/hw-plier-flat.png'
import iconHwPlierLock from '../assets/pallet-warehouse-mock/tertiary/hw-plier-lock.png'
import iconHwPlierPipe from '../assets/pallet-warehouse-mock/tertiary/hw-plier-pipe.png'
import iconHwPlierCirclip from '../assets/pallet-warehouse-mock/tertiary/hw-plier-circlip.png'
import iconHwPumpCentrifugal from '../assets/pallet-warehouse-mock/tertiary/hw-pump-centrifugal.png'
import iconHwPumpSelfPriming from '../assets/pallet-warehouse-mock/tertiary/hw-pump-self-priming.png'
import iconHwPumpSubmersible from '../assets/pallet-warehouse-mock/tertiary/hw-pump-submersible.png'
import iconHwPumpGear from '../assets/pallet-warehouse-mock/tertiary/hw-pump-gear.png'
import iconHwPumpDiaphragm from '../assets/pallet-warehouse-mock/tertiary/hw-pump-diaphragm.png'
import iconHwPumpVacuum from '../assets/pallet-warehouse-mock/tertiary/hw-pump-vacuum.png'
import iconHwPumpMagnetic from '../assets/pallet-warehouse-mock/tertiary/hw-pump-magnetic.png'
import iconHwRack from '../assets/pallet-warehouse-mock/tertiary/hw-rack.png'
import iconHwShelf from '../assets/pallet-warehouse-mock/tertiary/hw-shelf.png'
import iconHwToolCabinet from '../assets/pallet-warehouse-mock/tertiary/hw-tool-cabinet.png'
import iconHwStorageBench from '../assets/pallet-warehouse-mock/tertiary/hw-storage-bench.png'
import iconHwPallet from '../assets/pallet-warehouse-mock/tertiary/hw-pallet.png'
import iconHwStackingRack from '../assets/pallet-warehouse-mock/tertiary/hw-stacking-rack.png'
import iconHwKnifeFruit from '../assets/pallet-warehouse-mock/tertiary/hw-knife-fruit.png'
import iconHwKnifePocket from '../assets/pallet-warehouse-mock/tertiary/hw-knife-pocket.png'
import iconHwKnifeUtility from '../assets/pallet-warehouse-mock/tertiary/hw-knife-utility.png'
import iconHwKnifePruning from '../assets/pallet-warehouse-mock/tertiary/hw-knife-pruning.png'
import iconHwKnifeCraft from '../assets/pallet-warehouse-mock/tertiary/hw-knife-craft.png'
import iconHwBrushPaint from '../assets/pallet-warehouse-mock/tertiary/hw-brush-paint.png'
import iconHwBrushWire from '../assets/pallet-warehouse-mock/tertiary/hw-brush-wire.png'
import iconHwBrushClean from '../assets/pallet-warehouse-mock/tertiary/hw-brush-clean.png'
import iconHwBrushDust from '../assets/pallet-warehouse-mock/tertiary/hw-brush-dust.png'
import iconHwBrushDetail from '../assets/pallet-warehouse-mock/tertiary/hw-brush-detail.png'
import iconHwBrushSet from '../assets/pallet-warehouse-mock/tertiary/hw-brush-set.png'
import iconHwBrushRoller from '../assets/pallet-warehouse-mock/tertiary/hw-brush-roller.png'
import iconHwHandTruck from '../assets/pallet-warehouse-mock/tertiary/hw-hand-truck.png'
import iconHwPlatformTruck from '../assets/pallet-warehouse-mock/tertiary/hw-platform-truck.png'
import iconHwForklift from '../assets/pallet-warehouse-mock/tertiary/hw-forklift.png'
import iconHwHydraulicTruck from '../assets/pallet-warehouse-mock/tertiary/hw-hydraulic-truck.png'
import iconHwCart from '../assets/pallet-warehouse-mock/tertiary/hw-cart.png'
import iconHwHoist from '../assets/pallet-warehouse-mock/tertiary/hw-hoist.png'
import iconHwPlatformScissor from '../assets/pallet-warehouse-mock/tertiary/hw-platform-scissor.png'
import iconHwSdPhillips from '../assets/pallet-warehouse-mock/tertiary/hw-sd-phillips.png'
import iconHwSdFlat from '../assets/pallet-warehouse-mock/tertiary/hw-sd-flat.png'
import iconHwSdPrecision from '../assets/pallet-warehouse-mock/tertiary/hw-sd-precision.png'
import iconHwSdRatchet from '../assets/pallet-warehouse-mock/tertiary/hw-sd-ratchet.png'
import iconHwSdInsulated from '../assets/pallet-warehouse-mock/tertiary/hw-sd-insulated.png'
import iconHwSdMulti from '../assets/pallet-warehouse-mock/tertiary/hw-sd-multi.png'
import iconHwSdBits from '../assets/pallet-warehouse-mock/tertiary/hw-sd-bits.png'
import iconHwValveBall from '../assets/pallet-warehouse-mock/tertiary/hw-valve-ball.png'
import iconHwValveGate from '../assets/pallet-warehouse-mock/tertiary/hw-valve-gate.png'
import iconHwValveStop from '../assets/pallet-warehouse-mock/tertiary/hw-valve-stop.png'
import iconHwValveCheck from '../assets/pallet-warehouse-mock/tertiary/hw-valve-check.png'
import iconHwValveButterfly from '../assets/pallet-warehouse-mock/tertiary/hw-valve-butterfly.png'
import iconHwValveSafety from '../assets/pallet-warehouse-mock/tertiary/hw-valve-safety.png'
import iconHwValveSolenoid from '../assets/pallet-warehouse-mock/tertiary/hw-valve-solenoid.png'
import iconHwWelderElectric from '../assets/pallet-warehouse-mock/tertiary/hw-welder-electric.png'
import iconHwWelderGas from '../assets/pallet-warehouse-mock/tertiary/hw-welder-gas.png'
import iconHwPlasmaCutter from '../assets/pallet-warehouse-mock/tertiary/hw-plasma-cutter.png'
import iconHwWeldingTorch from '../assets/pallet-warehouse-mock/tertiary/hw-welding-torch.png'
import iconHwWeldingMask from '../assets/pallet-warehouse-mock/tertiary/hw-welding-mask.png'
import iconHwWeldingRod from '../assets/pallet-warehouse-mock/tertiary/hw-welding-rod.png'
import iconHwGasRegulator from '../assets/pallet-warehouse-mock/tertiary/hw-gas-regulator.png'
import iconHwPlasticWelder from '../assets/pallet-warehouse-mock/tertiary/hw-plastic-welder.png'
import iconHwPlasticExtruder from '../assets/pallet-warehouse-mock/tertiary/hw-plastic-extruder.png'
import iconHwInjectionMachine from '../assets/pallet-warehouse-mock/tertiary/hw-injection-machine.png'
import iconHwBlowMolding from '../assets/pallet-warehouse-mock/tertiary/hw-blow-molding.png'
import iconHwPlasticCrusher from '../assets/pallet-warehouse-mock/tertiary/hw-plastic-crusher.png'
import iconHwPlasticMixer from '../assets/pallet-warehouse-mock/tertiary/hw-plastic-mixer.png'
import iconHwThermoforming from '../assets/pallet-warehouse-mock/tertiary/hw-thermoforming.png'
import iconHwBenchVise from '../assets/pallet-warehouse-mock/tertiary/hw-bench-vise.png'
import iconHwBenchFile from '../assets/pallet-warehouse-mock/tertiary/hw-bench-file.png'
import iconHwScraper from '../assets/pallet-warehouse-mock/tertiary/hw-scraper.png'
import iconHwScribe from '../assets/pallet-warehouse-mock/tertiary/hw-scribe.png'
import iconHwBenchDrillParts from '../assets/pallet-warehouse-mock/tertiary/hw-bench-drill-parts.png'
import iconHwLayoutTool from '../assets/pallet-warehouse-mock/tertiary/hw-layout-tool.png'
import iconHwBenchSet from '../assets/pallet-warehouse-mock/tertiary/hw-bench-set.png'
import iconHwPipeSteel from '../assets/pallet-warehouse-mock/tertiary/hw-pipe-steel.png'
import iconHwPipePvc from '../assets/pallet-warehouse-mock/tertiary/hw-pipe-pvc.png'
import iconHwPipeFitting from '../assets/pallet-warehouse-mock/tertiary/hw-pipe-fitting.png'
import iconHwFlange from '../assets/pallet-warehouse-mock/tertiary/hw-flange.png'
import iconHwHose from '../assets/pallet-warehouse-mock/tertiary/hw-hose.png'
import iconHwQuickConnector from '../assets/pallet-warehouse-mock/tertiary/hw-quick-connector.png'
import iconHwPipeClamp from '../assets/pallet-warehouse-mock/tertiary/hw-pipe-clamp.png'
import iconHwKeychain from '../assets/pallet-warehouse-mock/tertiary/hw-keychain.png'
import iconHwBadge from '../assets/pallet-warehouse-mock/tertiary/hw-badge.png'
import iconHwBookmark from '../assets/pallet-warehouse-mock/tertiary/hw-bookmark.png'
import iconHwJewelryParts from '../assets/pallet-warehouse-mock/tertiary/hw-jewelry-parts.png'
import iconHwOrnament from '../assets/pallet-warehouse-mock/tertiary/hw-ornament.png'
import iconHwCoin from '../assets/pallet-warehouse-mock/tertiary/hw-coin.png'
import iconHwCraftParts from '../assets/pallet-warehouse-mock/tertiary/hw-craft-parts.png'
import iconHwBenchstationHeavy from '../assets/pallet-warehouse-mock/tertiary/hw-benchstation-heavy.png'
import iconHwBenchstationAntistatic from '../assets/pallet-warehouse-mock/tertiary/hw-benchstation-antistatic.png'
import iconHwBenchstationTool from '../assets/pallet-warehouse-mock/tertiary/hw-benchstation-tool.png'
import iconHwBenchstationInspect from '../assets/pallet-warehouse-mock/tertiary/hw-benchstation-inspect.png'
import iconHwBenchstationWeld from '../assets/pallet-warehouse-mock/tertiary/hw-benchstation-weld.png'
import iconHwBenchstationParts from '../assets/pallet-warehouse-mock/tertiary/hw-benchstation-parts.png'
import iconHwBenchstationCustom from '../assets/pallet-warehouse-mock/tertiary/hw-benchstation-custom.png'
import iconHwModel3d from '../assets/pallet-warehouse-mock/tertiary/hw-model-3d.png'
import iconHwModelCnc from '../assets/pallet-warehouse-mock/tertiary/hw-model-cnc.png'
import iconHwModelSilicone from '../assets/pallet-warehouse-mock/tertiary/hw-model-silicone.png'
import iconHwModelAppearance from '../assets/pallet-warehouse-mock/tertiary/hw-model-appearance.png'
import iconHwModelStructural from '../assets/pallet-warehouse-mock/tertiary/hw-model-structural.png'
import iconHwModelFixture from '../assets/pallet-warehouse-mock/tertiary/hw-model-fixture.png'
import iconHwModelMaterial from '../assets/pallet-warehouse-mock/tertiary/hw-model-material.png'
import iconHwGearboxGear from '../assets/pallet-warehouse-mock/tertiary/hw-gearbox-gear.png'
import iconHwGearboxWorm from '../assets/pallet-warehouse-mock/tertiary/hw-gearbox-worm.png'
import iconHwGearboxCycloid from '../assets/pallet-warehouse-mock/tertiary/hw-gearbox-cycloid.png'
import iconHwGearboxPlanetary from '../assets/pallet-warehouse-mock/tertiary/hw-gearbox-planetary.png'
import iconHwGearboxHarmonic from '../assets/pallet-warehouse-mock/tertiary/hw-gearbox-harmonic.png'
import iconHwGearboxBox from '../assets/pallet-warehouse-mock/tertiary/hw-gearbox-box.png'
import iconHwGearboxParts from '../assets/pallet-warehouse-mock/tertiary/hw-gearbox-parts.png'
import iconHw3dFdm from '../assets/pallet-warehouse-mock/tertiary/hw-3d-fdm.png'
import iconHw3dResin from '../assets/pallet-warehouse-mock/tertiary/hw-3d-resin.png'
import iconHw3dIndustrial from '../assets/pallet-warehouse-mock/tertiary/hw-3d-industrial.png'
import iconHw3dParts from '../assets/pallet-warehouse-mock/tertiary/hw-3d-parts.png'
import iconHw3dConsumable from '../assets/pallet-warehouse-mock/tertiary/hw-3d-consumable.png'
import iconHw3dScanner from '../assets/pallet-warehouse-mock/tertiary/hw-3d-scanner.png'
import iconHwMoldGuide from '../assets/pallet-warehouse-mock/tertiary/hw-mold-guide.png'
import iconHwMoldEjector from '../assets/pallet-warehouse-mock/tertiary/hw-mold-ejector.png'
import iconHwMoldBushing from '../assets/pallet-warehouse-mock/tertiary/hw-mold-bushing.png'
import iconHwMoldSpring from '../assets/pallet-warehouse-mock/tertiary/hw-mold-spring.png'
import iconHwMoldLocating from '../assets/pallet-warehouse-mock/tertiary/hw-mold-locating.png'
import iconHwMoldCooling from '../assets/pallet-warehouse-mock/tertiary/hw-mold-cooling.png'
import iconHwMoldInsert from '../assets/pallet-warehouse-mock/tertiary/hw-mold-insert.png'
import iconHwClutchEm from '../assets/pallet-warehouse-mock/tertiary/hw-clutch-em.png'
import iconHwClutchPowder from '../assets/pallet-warehouse-mock/tertiary/hw-clutch-powder.png'
import iconHwClutchFriction from '../assets/pallet-warehouse-mock/tertiary/hw-clutch-friction.png'
import iconHwClutchHydraulic from '../assets/pallet-warehouse-mock/tertiary/hw-clutch-hydraulic.png'
import iconHwClutchPneumatic from '../assets/pallet-warehouse-mock/tertiary/hw-clutch-pneumatic.png'
import iconHwClutchDisc from '../assets/pallet-warehouse-mock/tertiary/hw-clutch-disc.png'
import iconHwClutchBearing from '../assets/pallet-warehouse-mock/tertiary/hw-clutch-bearing.png'
import iconHwCopperTool from '../assets/pallet-warehouse-mock/tertiary/hw-copper-tool.png'
import iconHwExpContainer from '../assets/pallet-warehouse-mock/tertiary/hw-exp-container.png'
import iconHwCaliper from '../assets/pallet-warehouse-mock/tertiary/hw-caliper.png'
import iconHwMicrometer from '../assets/pallet-warehouse-mock/tertiary/hw-micrometer.png'
import iconHwDialIndicator from '../assets/pallet-warehouse-mock/tertiary/hw-dial-indicator.png'
import iconHwHeightGauge from '../assets/pallet-warehouse-mock/tertiary/hw-height-gauge.png'
import iconHwAngleRuler from '../assets/pallet-warehouse-mock/tertiary/hw-angle-ruler.png'
import iconHwRoughness from '../assets/pallet-warehouse-mock/tertiary/hw-roughness.png'
import iconHwMeasureSet from '../assets/pallet-warehouse-mock/tertiary/hw-measure-set.png'
import iconHwCutterCarbide from '../assets/pallet-warehouse-mock/tertiary/hw-cutter-carbide.png'
import iconHwCutterHss from '../assets/pallet-warehouse-mock/tertiary/hw-cutter-hss.png'
import iconHwCutterIndexable from '../assets/pallet-warehouse-mock/tertiary/hw-cutter-indexable.png'
import iconHwReamer from '../assets/pallet-warehouse-mock/tertiary/hw-reamer.png'
import iconHwBoring from '../assets/pallet-warehouse-mock/tertiary/hw-boring.png'
import iconHwMilling from '../assets/pallet-warehouse-mock/tertiary/hw-milling.png'
import iconHwSolderIron from '../assets/pallet-warehouse-mock/tertiary/hw-solder-iron.png'
import iconHwSolderWire from '../assets/pallet-warehouse-mock/tertiary/hw-solder-wire.png'
import iconHwFlux from '../assets/pallet-warehouse-mock/tertiary/hw-flux.png'
import iconHwDesolder from '../assets/pallet-warehouse-mock/tertiary/hw-desolder.png'
import iconHwReworkStation from '../assets/pallet-warehouse-mock/tertiary/hw-rework-station.png'
import iconHwGlueGun from '../assets/pallet-warehouse-mock/tertiary/hw-glue-gun.png'
import iconHwSolderParts from '../assets/pallet-warehouse-mock/tertiary/hw-solder-parts.png'
import iconHwTeachingModel from '../assets/pallet-warehouse-mock/tertiary/hw-teaching-model.png'
import iconHwOfficeParts from '../assets/pallet-warehouse-mock/tertiary/hw-office-parts.png'
import iconHwWhiteboardParts from '../assets/pallet-warehouse-mock/tertiary/hw-whiteboard-parts.png'
import iconHwCabinetLock from '../assets/pallet-warehouse-mock/tertiary/hw-cabinet-lock.png'
import iconHwDeskHardware from '../assets/pallet-warehouse-mock/tertiary/hw-desk-hardware.png'
import iconHwMeetingHardware from '../assets/pallet-warehouse-mock/tertiary/hw-meeting-hardware.png'
import iconHwBrakeEm from '../assets/pallet-warehouse-mock/tertiary/hw-brake-em.png'
import iconHwBrakePowder from '../assets/pallet-warehouse-mock/tertiary/hw-brake-powder.png'
import iconHwBrakePneumatic from '../assets/pallet-warehouse-mock/tertiary/hw-brake-pneumatic.png'
import iconHwBrakeHydraulic from '../assets/pallet-warehouse-mock/tertiary/hw-brake-hydraulic.png'
import iconHwBrakeMotor from '../assets/pallet-warehouse-mock/tertiary/hw-brake-motor.png'
import iconHwPlatformAlu from '../assets/pallet-warehouse-mock/tertiary/hw-platform-alu.png'
import iconHwPlatformVehicle from '../assets/pallet-warehouse-mock/tertiary/hw-platform-vehicle.png'
import iconHwScaffold from '../assets/pallet-warehouse-mock/tertiary/hw-scaffold.png'
import iconHwPlatformFolding from '../assets/pallet-warehouse-mock/tertiary/hw-platform-folding.png'
import iconHwPlatformInsulated from '../assets/pallet-warehouse-mock/tertiary/hw-platform-insulated.png'
import iconHwPlatformParts from '../assets/pallet-warehouse-mock/tertiary/hw-platform-parts.png'
import iconHwElderGrabBar from '../assets/pallet-warehouse-mock/tertiary/hw-elder-grab-bar.png'
import iconHwElderMagnifier from '../assets/pallet-warehouse-mock/tertiary/hw-elder-magnifier.png'
// 办公、文化三级类目新增图标（office- 前缀）；语义命中者复用已有资产变量（含 office-misc 共用“其他X”类）
import iconOfficeMisc from '../assets/pallet-warehouse-mock/tertiary/office-misc.png'
import iconOfficeResinCraft from '../assets/pallet-warehouse-mock/tertiary/office-resin-craft.png'
import iconOfficeMetalCraft from '../assets/pallet-warehouse-mock/tertiary/office-metal-craft.png'
import iconOfficeGlassCraft from '../assets/pallet-warehouse-mock/tertiary/office-glass-craft.png'
import iconOfficeCeramicCraft from '../assets/pallet-warehouse-mock/tertiary/office-ceramic-craft.png'
import iconOfficeWoodCraft from '../assets/pallet-warehouse-mock/tertiary/office-wood-craft.png'
import iconOfficeBalloon from '../assets/pallet-warehouse-mock/tertiary/office-balloon.png'
import iconOfficeRibbon from '../assets/pallet-warehouse-mock/tertiary/office-ribbon.png'
import iconOfficeFestivalLight from '../assets/pallet-warehouse-mock/tertiary/office-festival-light.png'
import iconOfficeDecorSet from '../assets/pallet-warehouse-mock/tertiary/office-decor-set.png'
import iconOfficeBackdrop from '../assets/pallet-warehouse-mock/tertiary/office-backdrop.png'
import iconOfficeGelPen from '../assets/pallet-warehouse-mock/tertiary/office-gel-pen.png'
import iconOfficeBallpoint from '../assets/pallet-warehouse-mock/tertiary/office-ballpoint.png'
import iconOfficeFountainPen from '../assets/pallet-warehouse-mock/tertiary/office-fountain-pen.png'
import iconOfficePencil from '../assets/pallet-warehouse-mock/tertiary/office-pencil.png'
import iconOfficeMarker from '../assets/pallet-warehouse-mock/tertiary/office-marker.png'
import iconOfficeEraser from '../assets/pallet-warehouse-mock/tertiary/office-eraser.png'
import iconOfficeRuler from '../assets/pallet-warehouse-mock/tertiary/office-ruler.png'
import iconOfficePencilCase from '../assets/pallet-warehouse-mock/tertiary/office-pencil-case.png'
import iconOfficeSharpener from '../assets/pallet-warehouse-mock/tertiary/office-sharpener.png'
import iconOfficeStationerySet from '../assets/pallet-warehouse-mock/tertiary/office-stationery-set.png'
import iconOfficeArtificialFlower from '../assets/pallet-warehouse-mock/tertiary/office-artificial-flower.png'
import iconOfficeArtificialPlant from '../assets/pallet-warehouse-mock/tertiary/office-artificial-plant.png'
import iconOfficeArtificialLawn from '../assets/pallet-warehouse-mock/tertiary/office-artificial-lawn.png'
import iconOfficeArtificialTree from '../assets/pallet-warehouse-mock/tertiary/office-artificial-tree.png'
import iconOfficeArtificialFruit from '../assets/pallet-warehouse-mock/tertiary/office-artificial-fruit.png'
import iconOfficeKeyBag from '../assets/pallet-warehouse-mock/tertiary/office-key-bag.png'
import iconOfficeKeyRing from '../assets/pallet-warehouse-mock/tertiary/office-key-ring.png'
import iconOfficeCardHolder from '../assets/pallet-warehouse-mock/tertiary/office-card-holder.png'
import iconOfficeKeyChain from '../assets/pallet-warehouse-mock/tertiary/office-key-chain.png'
import iconOfficeNotebook from '../assets/pallet-warehouse-mock/tertiary/office-notebook.png'
import iconOfficeMemoPad from '../assets/pallet-warehouse-mock/tertiary/office-memo-pad.png'
import iconOfficeSpiralBook from '../assets/pallet-warehouse-mock/tertiary/office-spiral-book.png'
import iconOfficeLooseLeaf from '../assets/pallet-warehouse-mock/tertiary/office-loose-leaf.png'
import iconOfficeStickyNote from '../assets/pallet-warehouse-mock/tertiary/office-sticky-note.png'
import iconOfficeChristmasTree from '../assets/pallet-warehouse-mock/tertiary/office-christmas-tree.png'
import iconOfficeChristmasBall from '../assets/pallet-warehouse-mock/tertiary/office-christmas-ball.png'
import iconOfficeChristmasHat from '../assets/pallet-warehouse-mock/tertiary/office-christmas-hat.png'
import iconOfficeChristmasLight from '../assets/pallet-warehouse-mock/tertiary/office-christmas-light.png'
import iconOfficeChristmasSock from '../assets/pallet-warehouse-mock/tertiary/office-christmas-sock.png'
import iconOfficePaint from '../assets/pallet-warehouse-mock/tertiary/office-paint.png'
import iconOfficePaintBrush from '../assets/pallet-warehouse-mock/tertiary/office-paint-brush.png'
import iconOfficeEasel from '../assets/pallet-warehouse-mock/tertiary/office-easel.png'
import iconOfficeXuanPaper from '../assets/pallet-warehouse-mock/tertiary/office-xuan-paper.png'
import iconOfficePalette from '../assets/pallet-warehouse-mock/tertiary/office-palette.png'
import iconOfficeFileRack from '../assets/pallet-warehouse-mock/tertiary/office-file-rack.png'
import iconOfficePenHolder from '../assets/pallet-warehouse-mock/tertiary/office-pen-holder.png'
import iconOfficeDocumentFile from '../assets/pallet-warehouse-mock/tertiary/office-document-file.png'
import iconOfficeDisplayRack from '../assets/pallet-warehouse-mock/tertiary/office-display-rack.png'
import iconOfficeDisplayBoard from '../assets/pallet-warehouse-mock/tertiary/office-display-board.png'
import iconOfficeLightBox from '../assets/pallet-warehouse-mock/tertiary/office-light-box.png'
import iconOfficeRollBanner from '../assets/pallet-warehouse-mock/tertiary/office-roll-banner.png'
import iconOfficeWindowProp from '../assets/pallet-warehouse-mock/tertiary/office-window-prop.png'
import iconOfficeStapler from '../assets/pallet-warehouse-mock/tertiary/office-stapler.png'
import iconOfficeHolePunch from '../assets/pallet-warehouse-mock/tertiary/office-hole-punch.png'
import iconOfficeGlue from '../assets/pallet-warehouse-mock/tertiary/office-glue.png'
import iconOfficeDeskMat from '../assets/pallet-warehouse-mock/tertiary/office-desk-mat.png'
import iconOfficeLantern from '../assets/pallet-warehouse-mock/tertiary/office-lantern.png'
import iconOfficeBunting from '../assets/pallet-warehouse-mock/tertiary/office-bunting.png'
import iconOfficeFestivalGiftBox from '../assets/pallet-warehouse-mock/tertiary/office-festival-gift-box.png'
import iconOfficePartySupply from '../assets/pallet-warehouse-mock/tertiary/office-party-supply.png'
import iconOfficeCeremonyProp from '../assets/pallet-warehouse-mock/tertiary/office-ceremony-prop.png'
import iconOfficePrinter from '../assets/pallet-warehouse-mock/tertiary/office-printer.png'
import iconOfficeShredder from '../assets/pallet-warehouse-mock/tertiary/office-shredder.png'
import iconOfficeAttendance from '../assets/pallet-warehouse-mock/tertiary/office-attendance.png'
import iconOfficeLaminator from '../assets/pallet-warehouse-mock/tertiary/office-laminator.png'
import iconOfficeMoneyCounter from '../assets/pallet-warehouse-mock/tertiary/office-money-counter.png'
import iconOfficeGiftSet from '../assets/pallet-warehouse-mock/tertiary/office-gift-set.png'
import iconOfficeTrophy from '../assets/pallet-warehouse-mock/tertiary/office-trophy.png'
import iconOfficeBusinessNotebook from '../assets/pallet-warehouse-mock/tertiary/office-business-notebook.png'
import iconOfficeGiftUsb from '../assets/pallet-warehouse-mock/tertiary/office-gift-usb.png'
import iconOfficeGiftPen from '../assets/pallet-warehouse-mock/tertiary/office-gift-pen.png'
import iconOfficeInvitation from '../assets/pallet-warehouse-mock/tertiary/office-invitation.png'
import iconOfficeWeddingDecor from '../assets/pallet-warehouse-mock/tertiary/office-wedding-decor.png'
import iconOfficeCandyBox from '../assets/pallet-warehouse-mock/tertiary/office-candy-box.png'
import iconOfficeWeddingAccessory from '../assets/pallet-warehouse-mock/tertiary/office-wedding-accessory.png'
import iconOfficeRedEnvelope from '../assets/pallet-warehouse-mock/tertiary/office-red-envelope.png'
import iconOfficePlannerBook from '../assets/pallet-warehouse-mock/tertiary/office-planner-book.png'
import iconOfficeWashiTape from '../assets/pallet-warehouse-mock/tertiary/office-washi-tape.png'
import iconOfficeSticker from '../assets/pallet-warehouse-mock/tertiary/office-sticker.png'
import iconOfficePlannerPen from '../assets/pallet-warehouse-mock/tertiary/office-planner-pen.png'
import iconOfficePlannerSet from '../assets/pallet-warehouse-mock/tertiary/office-planner-set.png'
import iconOfficeGuitar from '../assets/pallet-warehouse-mock/tertiary/office-guitar.png'
import iconOfficeHarmonica from '../assets/pallet-warehouse-mock/tertiary/office-harmonica.png'
import iconOfficeUkulele from '../assets/pallet-warehouse-mock/tertiary/office-ukulele.png'
import iconOfficeDrum from '../assets/pallet-warehouse-mock/tertiary/office-drum.png'
import iconOfficeFluteCn from '../assets/pallet-warehouse-mock/tertiary/office-flute-cn.png'
import iconOfficeSeal from '../assets/pallet-warehouse-mock/tertiary/office-seal.png'
import iconOfficeInkPad from '../assets/pallet-warehouse-mock/tertiary/office-ink-pad.png'
import iconOfficeFlag from '../assets/pallet-warehouse-mock/tertiary/office-flag.png'
import iconOfficeIdHolder from '../assets/pallet-warehouse-mock/tertiary/office-id-holder.png'
import iconOfficeSealBox from '../assets/pallet-warehouse-mock/tertiary/office-seal-box.png'
import iconOfficeCreativeOrnament from '../assets/pallet-warehouse-mock/tertiary/office-creative-ornament.png'
import iconOfficeCreativeCup from '../assets/pallet-warehouse-mock/tertiary/office-creative-cup.png'
import iconOfficeCreativeLight from '../assets/pallet-warehouse-mock/tertiary/office-creative-light.png'
import iconOfficeCreativeToy from '../assets/pallet-warehouse-mock/tertiary/office-creative-toy.png'
import iconOfficeCustomGift from '../assets/pallet-warehouse-mock/tertiary/office-custom-gift.png'
import iconOfficeResinOrnament from '../assets/pallet-warehouse-mock/tertiary/office-resin-ornament.png'
import iconOfficeMetalOrnament from '../assets/pallet-warehouse-mock/tertiary/office-metal-ornament.png'
import iconOfficeWoodOrnament from '../assets/pallet-warehouse-mock/tertiary/office-wood-ornament.png'
import iconOfficeCeramicOrnament from '../assets/pallet-warehouse-mock/tertiary/office-ceramic-ornament.png'
import iconOfficeCrystalOrnament from '../assets/pallet-warehouse-mock/tertiary/office-crystal-ornament.png'
import iconOfficeCopyPaper from '../assets/pallet-warehouse-mock/tertiary/office-copy-paper.png'
import iconOfficePrintPaper from '../assets/pallet-warehouse-mock/tertiary/office-print-paper.png'
import iconOfficeFaxPaper from '../assets/pallet-warehouse-mock/tertiary/office-fax-paper.png'
import iconOfficeCashPaper from '../assets/pallet-warehouse-mock/tertiary/office-cash-paper.png'
import iconOfficePhotoPaper from '../assets/pallet-warehouse-mock/tertiary/office-photo-paper.png'
import iconOfficeCulturalCreative from '../assets/pallet-warehouse-mock/tertiary/office-cultural-creative.png'
import iconOfficePainting from '../assets/pallet-warehouse-mock/tertiary/office-painting.png'
import iconOfficeIncenseWay from '../assets/pallet-warehouse-mock/tertiary/office-incense-way.png'
import iconOfficeTeaAccessory from '../assets/pallet-warehouse-mock/tertiary/office-tea-accessory.png'
import iconOfficeFigure from '../assets/pallet-warehouse-mock/tertiary/office-figure.png'
import iconOfficeAnimeBadge from '../assets/pallet-warehouse-mock/tertiary/office-anime-badge.png'
import iconOfficePoster from '../assets/pallet-warehouse-mock/tertiary/office-poster.png'
import iconOfficeCosProp from '../assets/pallet-warehouse-mock/tertiary/office-cos-prop.png'
import iconOfficeCharm from '../assets/pallet-warehouse-mock/tertiary/office-charm.png'
import iconOfficeCalculator from '../assets/pallet-warehouse-mock/tertiary/office-calculator.png'
import iconOfficeAccountBook from '../assets/pallet-warehouse-mock/tertiary/office-account-book.png'
import iconOfficeReceiptClip from '../assets/pallet-warehouse-mock/tertiary/office-receipt-clip.png'
import iconOfficeAbacus from '../assets/pallet-warehouse-mock/tertiary/office-abacus.png'
import iconOfficeFinanceSeal from '../assets/pallet-warehouse-mock/tertiary/office-finance-seal.png'
import iconOfficePrayerBeads from '../assets/pallet-warehouse-mock/tertiary/office-prayer-beads.png'
import iconOfficeIncenseBurner from '../assets/pallet-warehouse-mock/tertiary/office-incense-burner.png'
import iconOfficeReligiousPendant from '../assets/pallet-warehouse-mock/tertiary/office-religious-pendant.png'
import iconOfficeOfferingVessel from '../assets/pallet-warehouse-mock/tertiary/office-offering-vessel.png'
import iconOfficeReligiousGarment from '../assets/pallet-warehouse-mock/tertiary/office-religious-garment.png'
import iconOfficeInkCartridge from '../assets/pallet-warehouse-mock/tertiary/office-ink-cartridge.png'
import iconOfficeTonerCartridge from '../assets/pallet-warehouse-mock/tertiary/office-toner-cartridge.png'
import iconOfficeTonerPowder from '../assets/pallet-warehouse-mock/tertiary/office-toner-powder.png'
import iconOfficePrinterRibbon from '../assets/pallet-warehouse-mock/tertiary/office-printer-ribbon.png'
import iconOfficeBook from '../assets/pallet-warehouse-mock/tertiary/office-book.png'
import iconOfficeMagazine from '../assets/pallet-warehouse-mock/tertiary/office-magazine.png'
import iconOfficeTeachingAid from '../assets/pallet-warehouse-mock/tertiary/office-teaching-aid.png'
import iconOfficeMap from '../assets/pallet-warehouse-mock/tertiary/office-map.png'
import iconOfficeAvProduct from '../assets/pallet-warehouse-mock/tertiary/office-av-product.png'
import iconOfficeMagicProp from '../assets/pallet-warehouse-mock/tertiary/office-magic-prop.png'
import iconOfficePerformanceCostume from '../assets/pallet-warehouse-mock/tertiary/office-performance-costume.png'
import iconOfficePartyMask from '../assets/pallet-warehouse-mock/tertiary/office-party-mask.png'
import iconOfficeGlowStick from '../assets/pallet-warehouse-mock/tertiary/office-glow-stick.png'
import iconOfficeStageProp from '../assets/pallet-warehouse-mock/tertiary/office-stage-prop.png'
import iconOfficeCandle from '../assets/pallet-warehouse-mock/tertiary/office-candle.png'
import iconOfficePaperRitual from '../assets/pallet-warehouse-mock/tertiary/office-paper-ritual.png'
import iconOfficeFuneralGarment from '../assets/pallet-warehouse-mock/tertiary/office-funeral-garment.png'
import iconOfficeUrn from '../assets/pallet-warehouse-mock/tertiary/office-urn.png'
import iconOfficeRitualSet from '../assets/pallet-warehouse-mock/tertiary/office-ritual-set.png'
import iconOfficeMicroscope from '../assets/pallet-warehouse-mock/tertiary/office-microscope.png'
import iconOfficeGlobe from '../assets/pallet-warehouse-mock/tertiary/office-globe.png'
import iconOfficeTeachingChart from '../assets/pallet-warehouse-mock/tertiary/office-teaching-chart.png'
import iconOfficeLabEquipment from '../assets/pallet-warehouse-mock/tertiary/office-lab-equipment.png'
import iconOfficePaperCutting from '../assets/pallet-warehouse-mock/tertiary/office-paper-cutting.png'
import iconOfficeEmbroidery from '../assets/pallet-warehouse-mock/tertiary/office-embroidery.png'
import iconOfficeClayFigure from '../assets/pallet-warehouse-mock/tertiary/office-clay-figure.png'
import iconOfficeDoughFigure from '../assets/pallet-warehouse-mock/tertiary/office-dough-figure.png'
import iconOfficeWeaving from '../assets/pallet-warehouse-mock/tertiary/office-weaving.png'
import iconOfficeBeads from '../assets/pallet-warehouse-mock/tertiary/office-beads.png'
import iconOfficeTassel from '../assets/pallet-warehouse-mock/tertiary/office-tassel.png'
import iconOfficeChinaKnot from '../assets/pallet-warehouse-mock/tertiary/office-china-knot.png'
import iconOfficeCraftCord from '../assets/pallet-warehouse-mock/tertiary/office-craft-cord.png'
import iconOfficeBaseStand from '../assets/pallet-warehouse-mock/tertiary/office-base-stand.png'
import iconOfficeStamp from '../assets/pallet-warehouse-mock/tertiary/office-stamp.png'
import iconOfficeCoinAlbum from '../assets/pallet-warehouse-mock/tertiary/office-coin-album.png'
import iconOfficeCollectionCard from '../assets/pallet-warehouse-mock/tertiary/office-collection-card.png'
import iconOfficeGradingCase from '../assets/pallet-warehouse-mock/tertiary/office-grading-case.png'
import iconOfficeBeaker from '../assets/pallet-warehouse-mock/tertiary/office-beaker.png'
import iconOfficeTestTube from '../assets/pallet-warehouse-mock/tertiary/office-test-tube.png'
import iconOfficeCylinder from '../assets/pallet-warehouse-mock/tertiary/office-cylinder.png'
import iconOfficeDropper from '../assets/pallet-warehouse-mock/tertiary/office-dropper.png'
import iconOfficeLabRack from '../assets/pallet-warehouse-mock/tertiary/office-lab-rack.png'
import iconOfficePorcelainCollect from '../assets/pallet-warehouse-mock/tertiary/office-porcelain-collect.png'
import iconOfficeJadeCollect from '../assets/pallet-warehouse-mock/tertiary/office-jade-collect.png'
import iconOfficeBronzeCollect from '../assets/pallet-warehouse-mock/tertiary/office-bronze-collect.png'
import iconOfficePaintingCollect from '../assets/pallet-warehouse-mock/tertiary/office-painting-collect.png'
import iconOfficeCollectBox from '../assets/pallet-warehouse-mock/tertiary/office-collect-box.png'
import iconOfficeStudyMachine from '../assets/pallet-warehouse-mock/tertiary/office-study-machine.png'
import iconOfficeReadingPen from '../assets/pallet-warehouse-mock/tertiary/office-reading-pen.png'
import iconOfficeEDictionary from '../assets/pallet-warehouse-mock/tertiary/office-e-dictionary.png'
import iconOfficeRepeater from '../assets/pallet-warehouse-mock/tertiary/office-repeater.png'
import iconOfficeEarlyEducation from '../assets/pallet-warehouse-mock/tertiary/office-early-education.png'
import iconOfficeCouplet from '../assets/pallet-warehouse-mock/tertiary/office-couplet.png'
import iconOfficeWindowFlower from '../assets/pallet-warehouse-mock/tertiary/office-window-flower.png'
import iconOfficeLaiSee from '../assets/pallet-warehouse-mock/tertiary/office-lai-see.png'
import iconOfficeLanternCny from '../assets/pallet-warehouse-mock/tertiary/office-lantern-cny.png'
import iconOfficeNewYearPainting from '../assets/pallet-warehouse-mock/tertiary/office-new-year-painting.png'
import iconOfficeStrings from '../assets/pallet-warehouse-mock/tertiary/office-strings.png'
import iconOfficePick from '../assets/pallet-warehouse-mock/tertiary/office-pick.png'
import iconOfficeInstrumentBag from '../assets/pallet-warehouse-mock/tertiary/office-instrument-bag.png'
import iconOfficeTuner from '../assets/pallet-warehouse-mock/tertiary/office-tuner.png'
import iconOfficeStandStrap from '../assets/pallet-warehouse-mock/tertiary/office-stand-strap.png'
import iconOfficeViolin from '../assets/pallet-warehouse-mock/tertiary/office-violin.png'
import iconOfficePiano from '../assets/pallet-warehouse-mock/tertiary/office-piano.png'
import iconOfficeSaxophone from '../assets/pallet-warehouse-mock/tertiary/office-saxophone.png'
import iconOfficeFlute from '../assets/pallet-warehouse-mock/tertiary/office-flute.png'
import iconOfficeKeyboard from '../assets/pallet-warehouse-mock/tertiary/office-keyboard.png'
import iconOfficeGuzheng from '../assets/pallet-warehouse-mock/tertiary/office-guzheng.png'
import iconOfficePipa from '../assets/pallet-warehouse-mock/tertiary/office-pipa.png'
import iconOfficeErhu from '../assets/pallet-warehouse-mock/tertiary/office-erhu.png'
import iconOfficeHulusi from '../assets/pallet-warehouse-mock/tertiary/office-hulusi.png'
import iconOfficeYangqin from '../assets/pallet-warehouse-mock/tertiary/office-yangqin.png'
import iconOfficeMidiKeyboard from '../assets/pallet-warehouse-mock/tertiary/office-midi-keyboard.png'
import iconOfficeSoundCard from '../assets/pallet-warehouse-mock/tertiary/office-sound-card.png'
import iconOfficeMidiController from '../assets/pallet-warehouse-mock/tertiary/office-midi-controller.png'
import iconOfficeMusicSoftware from '../assets/pallet-warehouse-mock/tertiary/office-music-software.png'
import iconOfficeMonitorHeadphone from '../assets/pallet-warehouse-mock/tertiary/office-monitor-headphone.png'
import iconC1688_1829 from '../assets/pallet-warehouse-mock/tertiary/cate-1829.png'
import iconC1688_127446008 from '../assets/pallet-warehouse-mock/tertiary/cate-127446008.png'
import iconC1688_127504003 from '../assets/pallet-warehouse-mock/tertiary/cate-127504003.png'
import iconC1688_127452005 from '../assets/pallet-warehouse-mock/tertiary/cate-127452005.png'
import iconC1688_127492007 from '../assets/pallet-warehouse-mock/tertiary/cate-127492007.png'
import iconC1688_127462005 from '../assets/pallet-warehouse-mock/tertiary/cate-127462005.png'
import iconC1688_201350711 from '../assets/pallet-warehouse-mock/tertiary/cate-201350711.png'
import iconC1688_1037268 from '../assets/pallet-warehouse-mock/tertiary/cate-1037268.png'
import iconC1688_122706005 from '../assets/pallet-warehouse-mock/tertiary/cate-122706005.png'
import iconC1688_122722002 from '../assets/pallet-warehouse-mock/tertiary/cate-122722002.png'
import iconC1688_125742005 from '../assets/pallet-warehouse-mock/tertiary/cate-125742005.png'
import iconC1688_122722003 from '../assets/pallet-warehouse-mock/tertiary/cate-122722003.png'
import iconC1688_201828915 from '../assets/pallet-warehouse-mock/tertiary/cate-201828915.png'
import iconC1688_201231009 from '../assets/pallet-warehouse-mock/tertiary/cate-201231009.png'
import iconC1688_122668002 from '../assets/pallet-warehouse-mock/tertiary/cate-122668002.png'
import iconC1688_1753 from '../assets/pallet-warehouse-mock/tertiary/cate-1753.png'
import iconC1688_122722001 from '../assets/pallet-warehouse-mock/tertiary/cate-122722001.png'
import iconC1688_122700004 from '../assets/pallet-warehouse-mock/tertiary/cate-122700004.png'
import iconC1688_122710002 from '../assets/pallet-warehouse-mock/tertiary/cate-122710002.png'
import iconC1688_1037264 from '../assets/pallet-warehouse-mock/tertiary/cate-1037264.png'
import iconC1688_122700005 from '../assets/pallet-warehouse-mock/tertiary/cate-122700005.png'
import iconC1688_122708004 from '../assets/pallet-warehouse-mock/tertiary/cate-122708004.png'
import iconC1688_122698006 from '../assets/pallet-warehouse-mock/tertiary/cate-122698006.png'
import iconC1688_123280004 from '../assets/pallet-warehouse-mock/tertiary/cate-123280004.png'
import iconC1688_122702004 from '../assets/pallet-warehouse-mock/tertiary/cate-122702004.png'
import iconC1688_122706004 from '../assets/pallet-warehouse-mock/tertiary/cate-122706004.png'
import iconC1688_122708003 from '../assets/pallet-warehouse-mock/tertiary/cate-122708003.png'
import iconC1688_122702005 from '../assets/pallet-warehouse-mock/tertiary/cate-122702005.png'
import iconC1688_201559209 from '../assets/pallet-warehouse-mock/tertiary/cate-201559209.png'
import iconC1688_201556017 from '../assets/pallet-warehouse-mock/tertiary/cate-201556017.png'
import iconC1688_122704003 from '../assets/pallet-warehouse-mock/tertiary/cate-122704003.png'
import iconC1688_201201401 from '../assets/pallet-warehouse-mock/tertiary/cate-201201401.png'
import iconC1688_123270005 from '../assets/pallet-warehouse-mock/tertiary/cate-123270005.png'
import iconC1688_201895205 from '../assets/pallet-warehouse-mock/tertiary/cate-201895205.png'
import iconC1688_122698005 from '../assets/pallet-warehouse-mock/tertiary/cate-122698005.png'
import iconC1688_123282005 from '../assets/pallet-warehouse-mock/tertiary/cate-123282005.png'
import iconC1688_1037275 from '../assets/pallet-warehouse-mock/tertiary/cate-1037275.png'
import iconC1688_122708005 from '../assets/pallet-warehouse-mock/tertiary/cate-122708005.png'
import iconC1688_122384002 from '../assets/pallet-warehouse-mock/tertiary/cate-122384002.png'
import iconC1688_122402002 from '../assets/pallet-warehouse-mock/tertiary/cate-122402002.png'
import iconC1688_201878006 from '../assets/pallet-warehouse-mock/tertiary/cate-201878006.png'
import iconC1688_325 from '../assets/pallet-warehouse-mock/tertiary/cate-325.png'
import iconC1688_127498006 from '../assets/pallet-warehouse-mock/tertiary/cate-127498006.png'
import iconC1688_127490005 from '../assets/pallet-warehouse-mock/tertiary/cate-127490005.png'
import iconC1688_127484007 from '../assets/pallet-warehouse-mock/tertiary/cate-127484007.png'
import iconC1688_1045424 from '../assets/pallet-warehouse-mock/tertiary/cate-1045424.png'
import iconC1688_201345718 from '../assets/pallet-warehouse-mock/tertiary/cate-201345718.png'
import iconC1688_201152312 from '../assets/pallet-warehouse-mock/tertiary/cate-201152312.png'
import iconC1688_127486009 from '../assets/pallet-warehouse-mock/tertiary/cate-127486009.png'
import iconC1688_201179101 from '../assets/pallet-warehouse-mock/tertiary/cate-201179101.png'
import iconC1688_201160601 from '../assets/pallet-warehouse-mock/tertiary/cate-201160601.png'
import iconC1688_202029501 from '../assets/pallet-warehouse-mock/tertiary/cate-202029501.png'
import iconC1688_1031922 from '../assets/pallet-warehouse-mock/tertiary/cate-1031922.png'
import iconC1688_1033155 from '../assets/pallet-warehouse-mock/tertiary/cate-1033155.png'
import iconC1688_127896010 from '../assets/pallet-warehouse-mock/tertiary/cate-127896010.png'
import iconC1688_1033151 from '../assets/pallet-warehouse-mock/tertiary/cate-1033151.png'
import iconC1688_1033153 from '../assets/pallet-warehouse-mock/tertiary/cate-1033153.png'
import iconC1688_1033150 from '../assets/pallet-warehouse-mock/tertiary/cate-1033150.png'
import iconC1688_201034004 from '../assets/pallet-warehouse-mock/tertiary/cate-201034004.png'
import iconC1688_124742036 from '../assets/pallet-warehouse-mock/tertiary/cate-124742036.png'
import iconC1688_201276073 from '../assets/pallet-warehouse-mock/tertiary/cate-201276073.png'
import iconC1688_124154001 from '../assets/pallet-warehouse-mock/tertiary/cate-124154001.png'
import iconC1688_201028005 from '../assets/pallet-warehouse-mock/tertiary/cate-201028005.png'
import iconC1688_201194102 from '../assets/pallet-warehouse-mock/tertiary/cate-201194102.png'
import iconC1688_1033148 from '../assets/pallet-warehouse-mock/tertiary/cate-1033148.png'
import iconC1688_127894010 from '../assets/pallet-warehouse-mock/tertiary/cate-127894010.png'
import iconC1688_201163103 from '../assets/pallet-warehouse-mock/tertiary/cate-201163103.png'
import iconC1688_201028006 from '../assets/pallet-warehouse-mock/tertiary/cate-201028006.png'
import iconC1688_124746031 from '../assets/pallet-warehouse-mock/tertiary/cate-124746031.png'
import iconC1688_1033149 from '../assets/pallet-warehouse-mock/tertiary/cate-1033149.png'
import iconC1688_201248806 from '../assets/pallet-warehouse-mock/tertiary/cate-201248806.png'
import iconC1688_127924009 from '../assets/pallet-warehouse-mock/tertiary/cate-127924009.png'
import iconC1688_124152001 from '../assets/pallet-warehouse-mock/tertiary/cate-124152001.png'
import iconC1688_124746032 from '../assets/pallet-warehouse-mock/tertiary/cate-124746032.png'
import iconC1688_1037271 from '../assets/pallet-warehouse-mock/tertiary/cate-1037271.png'
import iconC1688_122700006 from '../assets/pallet-warehouse-mock/tertiary/cate-122700006.png'
import iconC1688_122706006 from '../assets/pallet-warehouse-mock/tertiary/cate-122706006.png'
import iconC1688_122708006 from '../assets/pallet-warehouse-mock/tertiary/cate-122708006.png'
import iconC1688_122700007 from '../assets/pallet-warehouse-mock/tertiary/cate-122700007.png'
import iconC1688_122702006 from '../assets/pallet-warehouse-mock/tertiary/cate-122702006.png'
import iconC1688_122700008 from '../assets/pallet-warehouse-mock/tertiary/cate-122700008.png'
import iconC1688_202032101 from '../assets/pallet-warehouse-mock/tertiary/cate-202032101.png'
import iconC1688_201973702 from '../assets/pallet-warehouse-mock/tertiary/cate-201973702.png'
import iconC1688_1034419 from '../assets/pallet-warehouse-mock/tertiary/cate-1034419.png'
import iconC1688_201183901 from '../assets/pallet-warehouse-mock/tertiary/cate-201183901.png'
import iconC1688_201331602 from '../assets/pallet-warehouse-mock/tertiary/cate-201331602.png'
import iconC1688_201158704 from '../assets/pallet-warehouse-mock/tertiary/cate-201158704.png'
import iconC1688_202029201 from '../assets/pallet-warehouse-mock/tertiary/cate-202029201.png'
import iconC1688_127484009 from '../assets/pallet-warehouse-mock/tertiary/cate-127484009.png'
import iconC1688_201157203 from '../assets/pallet-warehouse-mock/tertiary/cate-201157203.png'
import iconC1688_201240201 from '../assets/pallet-warehouse-mock/tertiary/cate-201240201.png'
import iconC1688_201239901 from '../assets/pallet-warehouse-mock/tertiary/cate-201239901.png'
import iconC1688_201238802 from '../assets/pallet-warehouse-mock/tertiary/cate-201238802.png'
import iconC1688_201238102 from '../assets/pallet-warehouse-mock/tertiary/cate-201238102.png'
import iconC1688_201240101 from '../assets/pallet-warehouse-mock/tertiary/cate-201240101.png'
import iconC1688_201237804 from '../assets/pallet-warehouse-mock/tertiary/cate-201237804.png'
import iconC1688_201239402 from '../assets/pallet-warehouse-mock/tertiary/cate-201239402.png'
import iconC1688_201238002 from '../assets/pallet-warehouse-mock/tertiary/cate-201238002.png'
import iconC1688_201238603 from '../assets/pallet-warehouse-mock/tertiary/cate-201238603.png'
import iconC1688_201240001 from '../assets/pallet-warehouse-mock/tertiary/cate-201240001.png'
import iconC1688_201233604 from '../assets/pallet-warehouse-mock/tertiary/cate-201233604.png'
import iconC1688_201239002 from '../assets/pallet-warehouse-mock/tertiary/cate-201239002.png'
import iconC1688_201237303 from '../assets/pallet-warehouse-mock/tertiary/cate-201237303.png'
import iconC1688_201235503 from '../assets/pallet-warehouse-mock/tertiary/cate-201235503.png'
import iconC1688_124264005 from '../assets/pallet-warehouse-mock/tertiary/cate-124264005.png'
import iconC1688_124262004 from '../assets/pallet-warehouse-mock/tertiary/cate-124262004.png'
import iconC1688_124272002 from '../assets/pallet-warehouse-mock/tertiary/cate-124272002.png'
import iconC1688_124272005 from '../assets/pallet-warehouse-mock/tertiary/cate-124272005.png'
import iconC1688_124190016 from '../assets/pallet-warehouse-mock/tertiary/cate-124190016.png'
import iconC1688_124262007 from '../assets/pallet-warehouse-mock/tertiary/cate-124262007.png'
import iconC1688_124190015 from '../assets/pallet-warehouse-mock/tertiary/cate-124190015.png'
import iconC1688_201256126 from '../assets/pallet-warehouse-mock/tertiary/cate-201256126.png'
import iconC1688_124270004 from '../assets/pallet-warehouse-mock/tertiary/cate-124270004.png'
import iconC1688_127864011 from '../assets/pallet-warehouse-mock/tertiary/cate-127864011.png'
import iconC1688_124268004 from '../assets/pallet-warehouse-mock/tertiary/cate-124268004.png'
import iconC1688_124272004 from '../assets/pallet-warehouse-mock/tertiary/cate-124272004.png'
import iconC1688_124262005 from '../assets/pallet-warehouse-mock/tertiary/cate-124262005.png'
import iconC1688_124190014 from '../assets/pallet-warehouse-mock/tertiary/cate-124190014.png'
import iconC1688_124274001 from '../assets/pallet-warehouse-mock/tertiary/cate-124274001.png'
import iconC1688_127924013 from '../assets/pallet-warehouse-mock/tertiary/cate-127924013.png'
import iconC1688_124270005 from '../assets/pallet-warehouse-mock/tertiary/cate-124270005.png'
import iconC1688_124272003 from '../assets/pallet-warehouse-mock/tertiary/cate-124272003.png'
import iconC1688_124262006 from '../assets/pallet-warehouse-mock/tertiary/cate-124262006.png'
import iconC1688_124270003 from '../assets/pallet-warehouse-mock/tertiary/cate-124270003.png'
import iconC1688_1043131 from '../assets/pallet-warehouse-mock/tertiary/cate-1043131.png'
import iconC1688_127464011 from '../assets/pallet-warehouse-mock/tertiary/cate-127464011.png'
import iconC1688_201336315 from '../assets/pallet-warehouse-mock/tertiary/cate-201336315.png'
import iconC1688_127500008 from '../assets/pallet-warehouse-mock/tertiary/cate-127500008.png'
import iconC1688_1034446 from '../assets/pallet-warehouse-mock/tertiary/cate-1034446.png'
import iconC1688_127486011 from '../assets/pallet-warehouse-mock/tertiary/cate-127486011.png'
import iconC1688_127498007 from '../assets/pallet-warehouse-mock/tertiary/cate-127498007.png'
import iconC1688_201305130 from '../assets/pallet-warehouse-mock/tertiary/cate-201305130.png'
import iconC1688_127496007 from '../assets/pallet-warehouse-mock/tertiary/cate-127496007.png'
import iconC1688_127486010 from '../assets/pallet-warehouse-mock/tertiary/cate-127486010.png'
import iconC1688_127442011 from '../assets/pallet-warehouse-mock/tertiary/cate-127442011.png'
import iconC1688_201754607 from '../assets/pallet-warehouse-mock/tertiary/cate-201754607.png'
import iconC1688_122306007 from '../assets/pallet-warehouse-mock/tertiary/cate-122306007.png'
import iconC1688_1748 from '../assets/pallet-warehouse-mock/tertiary/cate-1748.png'
import iconC1688_122372007 from '../assets/pallet-warehouse-mock/tertiary/cate-122372007.png'
import iconC1688_122338007 from '../assets/pallet-warehouse-mock/tertiary/cate-122338007.png'
import iconC1688_201774003 from '../assets/pallet-warehouse-mock/tertiary/cate-201774003.png'
import iconC1688_122306008 from '../assets/pallet-warehouse-mock/tertiary/cate-122306008.png'
import iconC1688_122318005 from '../assets/pallet-warehouse-mock/tertiary/cate-122318005.png'
import iconC1688_201253103 from '../assets/pallet-warehouse-mock/tertiary/cate-201253103.png'
import iconC1688_201159602 from '../assets/pallet-warehouse-mock/tertiary/cate-201159602.png'
import iconC1688_201255802 from '../assets/pallet-warehouse-mock/tertiary/cate-201255802.png'
import iconC1688_1044775 from '../assets/pallet-warehouse-mock/tertiary/cate-1044775.png'
import iconC1688_127294023 from '../assets/pallet-warehouse-mock/tertiary/cate-127294023.png'
import iconC1688_122388003 from '../assets/pallet-warehouse-mock/tertiary/cate-122388003.png'
import iconC1688_201159402 from '../assets/pallet-warehouse-mock/tertiary/cate-201159402.png'
import iconC1688_201251806 from '../assets/pallet-warehouse-mock/tertiary/cate-201251806.png'
import iconC1688_201222403 from '../assets/pallet-warehouse-mock/tertiary/cate-201222403.png'
import iconC1688_201160501 from '../assets/pallet-warehouse-mock/tertiary/cate-201160501.png'
import iconC1688_201249108 from '../assets/pallet-warehouse-mock/tertiary/cate-201249108.png'
import iconC1688_125752003 from '../assets/pallet-warehouse-mock/tertiary/cate-125752003.png'
import iconC1688_201257501 from '../assets/pallet-warehouse-mock/tertiary/cate-201257501.png'
import iconC1688_201160401 from '../assets/pallet-warehouse-mock/tertiary/cate-201160401.png'
import iconC1688_202029301 from '../assets/pallet-warehouse-mock/tertiary/cate-202029301.png'
import iconC1688_122310005 from '../assets/pallet-warehouse-mock/tertiary/cate-122310005.png'
import iconC1688_201156602 from '../assets/pallet-warehouse-mock/tertiary/cate-201156602.png'
import iconC1688_122396004 from '../assets/pallet-warehouse-mock/tertiary/cate-122396004.png'
import iconC1688_1043395 from '../assets/pallet-warehouse-mock/tertiary/cate-1043395.png'
import iconC1688_1746 from '../assets/pallet-warehouse-mock/tertiary/cate-1746.png'
import iconC1688_201230202 from '../assets/pallet-warehouse-mock/tertiary/cate-201230202.png'
import iconC1688_201151506 from '../assets/pallet-warehouse-mock/tertiary/cate-201151506.png'
import iconC1688_201148002 from '../assets/pallet-warehouse-mock/tertiary/cate-201148002.png'
import iconC1688_201229606 from '../assets/pallet-warehouse-mock/tertiary/cate-201229606.png'
import iconC1688_201151804 from '../assets/pallet-warehouse-mock/tertiary/cate-201151804.png'
import iconC1688_201545016 from '../assets/pallet-warehouse-mock/tertiary/cate-201545016.png'
import iconC1688_127406012 from '../assets/pallet-warehouse-mock/tertiary/cate-127406012.png'
import iconC1688_127822005 from '../assets/pallet-warehouse-mock/tertiary/cate-127822005.png'
import iconC1688_127422012 from '../assets/pallet-warehouse-mock/tertiary/cate-127422012.png'
import iconC1688_127868011 from '../assets/pallet-warehouse-mock/tertiary/cate-127868011.png'
import iconC1688_127314004 from '../assets/pallet-warehouse-mock/tertiary/cate-127314004.png'
import iconC1688_127432001 from '../assets/pallet-warehouse-mock/tertiary/cate-127432001.png'
import iconC1688_127490001 from '../assets/pallet-warehouse-mock/tertiary/cate-127490001.png'
import iconC1688_127414004 from '../assets/pallet-warehouse-mock/tertiary/cate-127414004.png'
import iconC1688_127406008 from '../assets/pallet-warehouse-mock/tertiary/cate-127406008.png'
import iconC1688_127812008 from '../assets/pallet-warehouse-mock/tertiary/cate-127812008.png'
import iconC1688_127418012 from '../assets/pallet-warehouse-mock/tertiary/cate-127418012.png'
import iconC1688_127834008 from '../assets/pallet-warehouse-mock/tertiary/cate-127834008.png'
import iconC1688_127448002 from '../assets/pallet-warehouse-mock/tertiary/cate-127448002.png'
import iconC1688_127826004 from '../assets/pallet-warehouse-mock/tertiary/cate-127826004.png'
import iconC1688_127426005 from '../assets/pallet-warehouse-mock/tertiary/cate-127426005.png'
import iconC1688_127406007 from '../assets/pallet-warehouse-mock/tertiary/cate-127406007.png'
import iconC1688_127412004 from '../assets/pallet-warehouse-mock/tertiary/cate-127412004.png'
import iconC1688_127394009 from '../assets/pallet-warehouse-mock/tertiary/cate-127394009.png'
import iconC1688_127394007 from '../assets/pallet-warehouse-mock/tertiary/cate-127394007.png'
import iconC1688_127424008 from '../assets/pallet-warehouse-mock/tertiary/cate-127424008.png'
import iconC1688_201547312 from '../assets/pallet-warehouse-mock/tertiary/cate-201547312.png'
import iconC1688_127278006 from '../assets/pallet-warehouse-mock/tertiary/cate-127278006.png'
import iconC1688_201620702 from '../assets/pallet-warehouse-mock/tertiary/cate-201620702.png'
import iconC1688_127450002 from '../assets/pallet-warehouse-mock/tertiary/cate-127450002.png'
import iconC1688_127398005 from '../assets/pallet-warehouse-mock/tertiary/cate-127398005.png'
import iconC1688_127404008 from '../assets/pallet-warehouse-mock/tertiary/cate-127404008.png'
import iconC1688_127398007 from '../assets/pallet-warehouse-mock/tertiary/cate-127398007.png'
import iconC1688_127406005 from '../assets/pallet-warehouse-mock/tertiary/cate-127406005.png'
import iconC1688_127422003 from '../assets/pallet-warehouse-mock/tertiary/cate-127422003.png'
import iconC1688_127494001 from '../assets/pallet-warehouse-mock/tertiary/cate-127494001.png'
import iconC1688_127394008 from '../assets/pallet-warehouse-mock/tertiary/cate-127394008.png'
import iconC1688_127300006 from '../assets/pallet-warehouse-mock/tertiary/cate-127300006.png'
import iconC1688_127402007 from '../assets/pallet-warehouse-mock/tertiary/cate-127402007.png'
import iconC1688_127426003 from '../assets/pallet-warehouse-mock/tertiary/cate-127426003.png'
import iconC1688_127322002 from '../assets/pallet-warehouse-mock/tertiary/cate-127322002.png'
import iconC1688_127466002 from '../assets/pallet-warehouse-mock/tertiary/cate-127466002.png'
import iconC1688_127388007 from '../assets/pallet-warehouse-mock/tertiary/cate-127388007.png'
import iconC1688_127464001 from '../assets/pallet-warehouse-mock/tertiary/cate-127464001.png'
import iconC1688_127402004 from '../assets/pallet-warehouse-mock/tertiary/cate-127402004.png'
import iconC1688_127434003 from '../assets/pallet-warehouse-mock/tertiary/cate-127434003.png'
import iconC1688_127424003 from '../assets/pallet-warehouse-mock/tertiary/cate-127424003.png'
import iconC1688_127312004 from '../assets/pallet-warehouse-mock/tertiary/cate-127312004.png'
import iconC1688_127420009 from '../assets/pallet-warehouse-mock/tertiary/cate-127420009.png'
import iconC1688_127402008 from '../assets/pallet-warehouse-mock/tertiary/cate-127402008.png'
import iconC1688_127414003 from '../assets/pallet-warehouse-mock/tertiary/cate-127414003.png'
import iconC1688_127400009 from '../assets/pallet-warehouse-mock/tertiary/cate-127400009.png'
import iconC1688_127462001 from '../assets/pallet-warehouse-mock/tertiary/cate-127462001.png'
import iconC1688_127464002 from '../assets/pallet-warehouse-mock/tertiary/cate-127464002.png'
import iconC1688_127434001 from '../assets/pallet-warehouse-mock/tertiary/cate-127434001.png'
import iconC1688_127406009 from '../assets/pallet-warehouse-mock/tertiary/cate-127406009.png'
import iconC1688_127294004 from '../assets/pallet-warehouse-mock/tertiary/cate-127294004.png'
import iconC1688_127400004 from '../assets/pallet-warehouse-mock/tertiary/cate-127400004.png'
import iconC1688_127492001 from '../assets/pallet-warehouse-mock/tertiary/cate-127492001.png'
import iconC1688_127814005 from '../assets/pallet-warehouse-mock/tertiary/cate-127814005.png'
import iconC1688_127412006 from '../assets/pallet-warehouse-mock/tertiary/cate-127412006.png'
import iconC1688_127466001 from '../assets/pallet-warehouse-mock/tertiary/cate-127466001.png'
import iconC1688_127390016 from '../assets/pallet-warehouse-mock/tertiary/cate-127390016.png'
import iconC1688_201158002 from '../assets/pallet-warehouse-mock/tertiary/cate-201158002.png'
import iconC1688_326 from '../assets/pallet-warehouse-mock/tertiary/cate-326.png'
import iconC1688_122402001 from '../assets/pallet-warehouse-mock/tertiary/cate-122402001.png'
import iconC1688_127500009 from '../assets/pallet-warehouse-mock/tertiary/cate-127500009.png'
import iconC1688_127496011 from '../assets/pallet-warehouse-mock/tertiary/cate-127496011.png'
import iconC1688_201221407 from '../assets/pallet-warehouse-mock/tertiary/cate-201221407.png'
import iconC1688_201217611 from '../assets/pallet-warehouse-mock/tertiary/cate-201217611.png'
import iconC1688_201222610 from '../assets/pallet-warehouse-mock/tertiary/cate-201222610.png'
import iconC1688_201221006 from '../assets/pallet-warehouse-mock/tertiary/cate-201221006.png'
import iconC1688_201228805 from '../assets/pallet-warehouse-mock/tertiary/cate-201228805.png'
import iconC1688_1044138 from '../assets/pallet-warehouse-mock/tertiary/cate-1044138.png'
import iconC1688_127462006 from '../assets/pallet-warehouse-mock/tertiary/cate-127462006.png'
import iconC1688_127446009 from '../assets/pallet-warehouse-mock/tertiary/cate-127446009.png'
import iconC1688_1034406 from '../assets/pallet-warehouse-mock/tertiary/cate-1034406.png'
import iconC1688_127496010 from '../assets/pallet-warehouse-mock/tertiary/cate-127496010.png'
import iconC1688_127500007 from '../assets/pallet-warehouse-mock/tertiary/cate-127500007.png'
import iconC1688_127496009 from '../assets/pallet-warehouse-mock/tertiary/cate-127496009.png'
import iconC1688_1037031 from '../assets/pallet-warehouse-mock/tertiary/cate-1037031.png'
import iconC1688_1037034 from '../assets/pallet-warehouse-mock/tertiary/cate-1037034.png'
import iconC1688_1037033 from '../assets/pallet-warehouse-mock/tertiary/cate-1037033.png'
import iconC1688_1037027 from '../assets/pallet-warehouse-mock/tertiary/cate-1037027.png'
import iconC1688_1037028 from '../assets/pallet-warehouse-mock/tertiary/cate-1037028.png'
import iconC1688_1037030 from '../assets/pallet-warehouse-mock/tertiary/cate-1037030.png'
import iconC1688_1037032 from '../assets/pallet-warehouse-mock/tertiary/cate-1037032.png'
import iconC1688_1745 from '../assets/pallet-warehouse-mock/tertiary/cate-1745.png'
import iconC1688_122702003 from '../assets/pallet-warehouse-mock/tertiary/cate-122702003.png'
import iconC1688_1743 from '../assets/pallet-warehouse-mock/tertiary/cate-1743.png'
import iconC1688_201867501 from '../assets/pallet-warehouse-mock/tertiary/cate-201867501.png'
import iconC1688_1039848 from '../assets/pallet-warehouse-mock/tertiary/cate-1039848.png'
import iconC1688_201335221 from '../assets/pallet-warehouse-mock/tertiary/cate-201335221.png'
import iconC1688_127174002 from '../assets/pallet-warehouse-mock/tertiary/cate-127174002.png'
import iconC1688_1033987 from '../assets/pallet-warehouse-mock/tertiary/cate-1033987.png'
import iconC1688_201858803 from '../assets/pallet-warehouse-mock/tertiary/cate-201858803.png'
import iconC1688_201873301 from '../assets/pallet-warehouse-mock/tertiary/cate-201873301.png'
import iconC1688_201870302 from '../assets/pallet-warehouse-mock/tertiary/cate-201870302.png'
import iconC1688_201868302 from '../assets/pallet-warehouse-mock/tertiary/cate-201868302.png'
import iconC1688_201869602 from '../assets/pallet-warehouse-mock/tertiary/cate-201869602.png'
import iconC1688_201873401 from '../assets/pallet-warehouse-mock/tertiary/cate-201873401.png'
import iconC1688_201866703 from '../assets/pallet-warehouse-mock/tertiary/cate-201866703.png'
import iconC1688_201871202 from '../assets/pallet-warehouse-mock/tertiary/cate-201871202.png'
import iconC1688_201868602 from '../assets/pallet-warehouse-mock/tertiary/cate-201868602.png'
import iconC1688_201859004 from '../assets/pallet-warehouse-mock/tertiary/cate-201859004.png'
import iconC1688_201871702 from '../assets/pallet-warehouse-mock/tertiary/cate-201871702.png'
import iconC1688_201220505 from '../assets/pallet-warehouse-mock/tertiary/cate-201220505.png'
import iconC1688_201221212 from '../assets/pallet-warehouse-mock/tertiary/cate-201221212.png'
import iconC1688_201901402 from '../assets/pallet-warehouse-mock/tertiary/cate-201901402.png'
import iconC1688_201897602 from '../assets/pallet-warehouse-mock/tertiary/cate-201897602.png'
import iconC1688_201900201 from '../assets/pallet-warehouse-mock/tertiary/cate-201900201.png'
import iconC1688_201901401 from '../assets/pallet-warehouse-mock/tertiary/cate-201901401.png'
import iconC1688_201900301 from '../assets/pallet-warehouse-mock/tertiary/cate-201900301.png'
import iconC1688_127162001 from '../assets/pallet-warehouse-mock/tertiary/cate-127162001.png'
import iconC1688_201228407 from '../assets/pallet-warehouse-mock/tertiary/cate-201228407.png'
import iconC1688_201834316 from '../assets/pallet-warehouse-mock/tertiary/cate-201834316.png'
import iconC1688_1034448 from '../assets/pallet-warehouse-mock/tertiary/cate-1034448.png'
import iconC1688_1033504 from '../assets/pallet-warehouse-mock/tertiary/cate-1033504.png'
import iconC1688_122098004 from '../assets/pallet-warehouse-mock/tertiary/cate-122098004.png'
import iconC1688_1033511 from '../assets/pallet-warehouse-mock/tertiary/cate-1033511.png'
import iconC1688_123110002 from '../assets/pallet-warehouse-mock/tertiary/cate-123110002.png'
import iconC1688_201901404 from '../assets/pallet-warehouse-mock/tertiary/cate-201901404.png'
import iconC1688_1033513 from '../assets/pallet-warehouse-mock/tertiary/cate-1033513.png'
import iconC1688_1033508 from '../assets/pallet-warehouse-mock/tertiary/cate-1033508.png'
import iconC1688_1033506 from '../assets/pallet-warehouse-mock/tertiary/cate-1033506.png'
import iconC1688_1816 from '../assets/pallet-warehouse-mock/tertiary/cate-1816.png'
import iconC1688_123122001 from '../assets/pallet-warehouse-mock/tertiary/cate-123122001.png'
import iconC1688_1033512 from '../assets/pallet-warehouse-mock/tertiary/cate-1033512.png'
import iconC1688_123168001 from '../assets/pallet-warehouse-mock/tertiary/cate-123168001.png'
import iconC1688_123162001 from '../assets/pallet-warehouse-mock/tertiary/cate-123162001.png'
import iconC1688_201909501 from '../assets/pallet-warehouse-mock/tertiary/cate-201909501.png'
import iconC1688_201910202 from '../assets/pallet-warehouse-mock/tertiary/cate-201910202.png'
import iconC1688_123118002 from '../assets/pallet-warehouse-mock/tertiary/cate-123118002.png'
import iconC1688_123122002 from '../assets/pallet-warehouse-mock/tertiary/cate-123122002.png'
import iconC1688_201909601 from '../assets/pallet-warehouse-mock/tertiary/cate-201909601.png'
import iconC1688_124812001 from '../assets/pallet-warehouse-mock/tertiary/cate-124812001.png'
import iconC1688_1033510 from '../assets/pallet-warehouse-mock/tertiary/cate-1033510.png'
import iconC1688_124856002 from '../assets/pallet-warehouse-mock/tertiary/cate-124856002.png'
import iconC1688_201907602 from '../assets/pallet-warehouse-mock/tertiary/cate-201907602.png'
import iconC1688_123168002 from '../assets/pallet-warehouse-mock/tertiary/cate-123168002.png'
import iconC1688_202152333 from '../assets/pallet-warehouse-mock/tertiary/cate-202152333.png'
import iconC1688_1033514 from '../assets/pallet-warehouse-mock/tertiary/cate-1033514.png'
import iconC1688_122122002 from '../assets/pallet-warehouse-mock/tertiary/cate-122122002.png'
import iconC1688_1037036 from '../assets/pallet-warehouse-mock/tertiary/cate-1037036.png'
import iconC1688_201877706 from '../assets/pallet-warehouse-mock/tertiary/cate-201877706.png'
import iconC1688_125314001 from '../assets/pallet-warehouse-mock/tertiary/cate-125314001.png'
import iconC1688_125312002 from '../assets/pallet-warehouse-mock/tertiary/cate-125312002.png'
import iconC1688_1031887 from '../assets/pallet-warehouse-mock/tertiary/cate-1031887.png'
import iconC1688_201883105 from '../assets/pallet-warehouse-mock/tertiary/cate-201883105.png'
import iconC1688_201883705 from '../assets/pallet-warehouse-mock/tertiary/cate-201883705.png'
import iconC1688_201888305 from '../assets/pallet-warehouse-mock/tertiary/cate-201888305.png'
import iconC1688_201908501 from '../assets/pallet-warehouse-mock/tertiary/cate-201908501.png'
import iconC1688_201886304 from '../assets/pallet-warehouse-mock/tertiary/cate-201886304.png'
import iconC1688_123116001 from '../assets/pallet-warehouse-mock/tertiary/cate-123116001.png'
import iconC1688_201901603 from '../assets/pallet-warehouse-mock/tertiary/cate-201901603.png'
import iconC1688_201904404 from '../assets/pallet-warehouse-mock/tertiary/cate-201904404.png'
import iconC1688_125292001 from '../assets/pallet-warehouse-mock/tertiary/cate-125292001.png'
import iconC1688_127882009 from '../assets/pallet-warehouse-mock/tertiary/cate-127882009.png'
import iconC1688_1810 from '../assets/pallet-warehouse-mock/tertiary/cate-1810.png'
import iconC1688_1044674 from '../assets/pallet-warehouse-mock/tertiary/cate-1044674.png'
import iconC1688_1044659 from '../assets/pallet-warehouse-mock/tertiary/cate-1044659.png'
import iconC1688_1044663 from '../assets/pallet-warehouse-mock/tertiary/cate-1044663.png'
import iconC1688_1044661 from '../assets/pallet-warehouse-mock/tertiary/cate-1044661.png'
import iconC1688_1044662 from '../assets/pallet-warehouse-mock/tertiary/cate-1044662.png'
import iconC1688_1044677 from '../assets/pallet-warehouse-mock/tertiary/cate-1044677.png'
import iconC1688_1045354 from '../assets/pallet-warehouse-mock/tertiary/cate-1045354.png'
import iconC1688_1045353 from '../assets/pallet-warehouse-mock/tertiary/cate-1045353.png'
import iconC1688_1044693 from '../assets/pallet-warehouse-mock/tertiary/cate-1044693.png'
import iconC1688_1048074 from '../assets/pallet-warehouse-mock/tertiary/cate-1048074.png'
import iconC1688_125318001 from '../assets/pallet-warehouse-mock/tertiary/cate-125318001.png'
import iconC1688_201901704 from '../assets/pallet-warehouse-mock/tertiary/cate-201901704.png'
import iconC1688_1045355 from '../assets/pallet-warehouse-mock/tertiary/cate-1045355.png'
import iconC1688_201925702 from '../assets/pallet-warehouse-mock/tertiary/cate-201925702.png'
import iconC1688_201926001 from '../assets/pallet-warehouse-mock/tertiary/cate-201926001.png'
import iconC1688_125396002 from '../assets/pallet-warehouse-mock/tertiary/cate-125396002.png'
import iconC1688_1044690 from '../assets/pallet-warehouse-mock/tertiary/cate-1044690.png'
import iconC1688_1044684 from '../assets/pallet-warehouse-mock/tertiary/cate-1044684.png'
import iconC1688_201925901 from '../assets/pallet-warehouse-mock/tertiary/cate-201925901.png'
import iconC1688_201913506 from '../assets/pallet-warehouse-mock/tertiary/cate-201913506.png'
import iconC1688_201908003 from '../assets/pallet-warehouse-mock/tertiary/cate-201908003.png'
import iconC1688_201925801 from '../assets/pallet-warehouse-mock/tertiary/cate-201925801.png'
import iconC1688_125312001 from '../assets/pallet-warehouse-mock/tertiary/cate-125312001.png'
import iconC1688_125392002 from '../assets/pallet-warehouse-mock/tertiary/cate-125392002.png'
import iconC1688_1045356 from '../assets/pallet-warehouse-mock/tertiary/cate-1045356.png'
import iconC1688_201925701 from '../assets/pallet-warehouse-mock/tertiary/cate-201925701.png'
import iconC1688_125316001 from '../assets/pallet-warehouse-mock/tertiary/cate-125316001.png'
import iconC1688_201900509 from '../assets/pallet-warehouse-mock/tertiary/cate-201900509.png'
import iconC1688_1044694 from '../assets/pallet-warehouse-mock/tertiary/cate-1044694.png'
import iconC1688_125388002 from '../assets/pallet-warehouse-mock/tertiary/cate-125388002.png'
import iconC1688_122208002 from '../assets/pallet-warehouse-mock/tertiary/cate-122208002.png'
import iconC1688_125400003 from '../assets/pallet-warehouse-mock/tertiary/cate-125400003.png'
import iconC1688_1033536 from '../assets/pallet-warehouse-mock/tertiary/cate-1033536.png'
import iconC1688_1033544 from '../assets/pallet-warehouse-mock/tertiary/cate-1033544.png'
import iconC1688_1033543 from '../assets/pallet-warehouse-mock/tertiary/cate-1033543.png'
import iconC1688_1033540 from '../assets/pallet-warehouse-mock/tertiary/cate-1033540.png'
import iconC1688_1033547 from '../assets/pallet-warehouse-mock/tertiary/cate-1033547.png'
import iconC1688_1033542 from '../assets/pallet-warehouse-mock/tertiary/cate-1033542.png'
import iconC1688_1033548 from '../assets/pallet-warehouse-mock/tertiary/cate-1033548.png'
import iconC1688_201901105 from '../assets/pallet-warehouse-mock/tertiary/cate-201901105.png'
import iconC1688_201924801 from '../assets/pallet-warehouse-mock/tertiary/cate-201924801.png'
import iconC1688_1033541 from '../assets/pallet-warehouse-mock/tertiary/cate-1033541.png'
import iconC1688_1033549 from '../assets/pallet-warehouse-mock/tertiary/cate-1033549.png'
import iconC1688_1033545 from '../assets/pallet-warehouse-mock/tertiary/cate-1033545.png'
import iconC1688_1819 from '../assets/pallet-warehouse-mock/tertiary/cate-1819.png'
import iconC1688_1033537 from '../assets/pallet-warehouse-mock/tertiary/cate-1033537.png'
import iconC1688_1033539 from '../assets/pallet-warehouse-mock/tertiary/cate-1033539.png'
import iconC1688_127278001 from '../assets/pallet-warehouse-mock/tertiary/cate-127278001.png'
import iconC1688_1036804 from '../assets/pallet-warehouse-mock/tertiary/cate-1036804.png'
import iconC1688_201898703 from '../assets/pallet-warehouse-mock/tertiary/cate-201898703.png'
import iconC1688_1035649 from '../assets/pallet-warehouse-mock/tertiary/cate-1035649.png'
import iconC1688_1035630 from '../assets/pallet-warehouse-mock/tertiary/cate-1035630.png'
import iconC1688_201908605 from '../assets/pallet-warehouse-mock/tertiary/cate-201908605.png'
import iconC1688_1033538 from '../assets/pallet-warehouse-mock/tertiary/cate-1033538.png'
import iconC1688_201877901 from '../assets/pallet-warehouse-mock/tertiary/cate-201877901.png'
import iconC1688_201924901 from '../assets/pallet-warehouse-mock/tertiary/cate-201924901.png'
import iconC1688_1044793 from '../assets/pallet-warehouse-mock/tertiary/cate-1044793.png'
import iconC1688_125476001 from '../assets/pallet-warehouse-mock/tertiary/cate-125476001.png'
import iconC1688_201906103 from '../assets/pallet-warehouse-mock/tertiary/cate-201906103.png'
import iconC1688_201908909 from '../assets/pallet-warehouse-mock/tertiary/cate-201908909.png'
import iconC1688_201877801 from '../assets/pallet-warehouse-mock/tertiary/cate-201877801.png'
import iconC1688_201901602 from '../assets/pallet-warehouse-mock/tertiary/cate-201901602.png'
import iconC1688_201901403 from '../assets/pallet-warehouse-mock/tertiary/cate-201901403.png'
import iconC1688_201900303 from '../assets/pallet-warehouse-mock/tertiary/cate-201900303.png'
import iconC1688_201917302 from '../assets/pallet-warehouse-mock/tertiary/cate-201917302.png'
import iconC1688_201924701 from '../assets/pallet-warehouse-mock/tertiary/cate-201924701.png'
import iconC1688_1048073 from '../assets/pallet-warehouse-mock/tertiary/cate-1048073.png'
import iconC1688_1048087 from '../assets/pallet-warehouse-mock/tertiary/cate-1048087.png'
import iconC1688_122096002 from '../assets/pallet-warehouse-mock/tertiary/cate-122096002.png'
import iconC1688_123114001 from '../assets/pallet-warehouse-mock/tertiary/cate-123114001.png'
import iconC1688_1048085 from '../assets/pallet-warehouse-mock/tertiary/cate-1048085.png'
import iconC1688_123110001 from '../assets/pallet-warehouse-mock/tertiary/cate-123110001.png'
import iconC1688_1048077 from '../assets/pallet-warehouse-mock/tertiary/cate-1048077.png'
import iconC1688_1048075 from '../assets/pallet-warehouse-mock/tertiary/cate-1048075.png'
import iconC1688_122078002 from '../assets/pallet-warehouse-mock/tertiary/cate-122078002.png'
import iconC1688_121892001 from '../assets/pallet-warehouse-mock/tertiary/cate-121892001.png'
import iconC1688_1037037 from '../assets/pallet-warehouse-mock/tertiary/cate-1037037.png'
import iconC1688_121896001 from '../assets/pallet-warehouse-mock/tertiary/cate-121896001.png'
import iconC1688_1033340 from '../assets/pallet-warehouse-mock/tertiary/cate-1033340.png'
import iconC1688_1033344 from '../assets/pallet-warehouse-mock/tertiary/cate-1033344.png'
import iconC1688_1044997 from '../assets/pallet-warehouse-mock/tertiary/cate-1044997.png'
import iconC1688_202056705 from '../assets/pallet-warehouse-mock/tertiary/cate-202056705.png'
import iconC1688_202056206 from '../assets/pallet-warehouse-mock/tertiary/cate-202056206.png'
import iconC1688_1044996 from '../assets/pallet-warehouse-mock/tertiary/cate-1044996.png'
import iconC1688_200924006 from '../assets/pallet-warehouse-mock/tertiary/cate-200924006.png'
import iconC1688_1033469 from '../assets/pallet-warehouse-mock/tertiary/cate-1033469.png'
import iconC1688_1033467 from '../assets/pallet-warehouse-mock/tertiary/cate-1033467.png'
import iconC1688_1033471 from '../assets/pallet-warehouse-mock/tertiary/cate-1033471.png'
import iconC1688_1033472 from '../assets/pallet-warehouse-mock/tertiary/cate-1033472.png'
import iconC1688_1033468 from '../assets/pallet-warehouse-mock/tertiary/cate-1033468.png'
import iconC1688_1033466 from '../assets/pallet-warehouse-mock/tertiary/cate-1033466.png'
import iconC1688_1033470 from '../assets/pallet-warehouse-mock/tertiary/cate-1033470.png'
import iconC1688_1033474 from '../assets/pallet-warehouse-mock/tertiary/cate-1033474.png'
import iconC1688_1033475 from '../assets/pallet-warehouse-mock/tertiary/cate-1033475.png'
import iconC1688_1033483 from '../assets/pallet-warehouse-mock/tertiary/cate-1033483.png'
import iconC1688_1033473 from '../assets/pallet-warehouse-mock/tertiary/cate-1033473.png'
import iconC1688_1033476 from '../assets/pallet-warehouse-mock/tertiary/cate-1033476.png'
import iconC1688_122102003 from '../assets/pallet-warehouse-mock/tertiary/cate-122102003.png'
import iconC1688_122128001 from '../assets/pallet-warehouse-mock/tertiary/cate-122128001.png'
import iconC1688_122126001 from '../assets/pallet-warehouse-mock/tertiary/cate-122126001.png'
import iconC1688_122092004 from '../assets/pallet-warehouse-mock/tertiary/cate-122092004.png'
import iconC1688_122096004 from '../assets/pallet-warehouse-mock/tertiary/cate-122096004.png'
import iconC1688_1048082 from '../assets/pallet-warehouse-mock/tertiary/cate-1048082.png'
import iconC1688_122092003 from '../assets/pallet-warehouse-mock/tertiary/cate-122092003.png'
import iconC1688_122124001 from '../assets/pallet-warehouse-mock/tertiary/cate-122124001.png'
import iconC1688_122108004 from '../assets/pallet-warehouse-mock/tertiary/cate-122108004.png'
import iconC1688_122098003 from '../assets/pallet-warehouse-mock/tertiary/cate-122098003.png'
import iconC1688_1042212 from '../assets/pallet-warehouse-mock/tertiary/cate-1042212.png'
import iconC1688_123184001 from '../assets/pallet-warehouse-mock/tertiary/cate-123184001.png'
import iconC1688_123866003 from '../assets/pallet-warehouse-mock/tertiary/cate-123866003.png'
import iconC1688_1036033 from '../assets/pallet-warehouse-mock/tertiary/cate-1036033.png'
import iconC1688_1033576 from '../assets/pallet-warehouse-mock/tertiary/cate-1033576.png'
import iconC1688_1036037 from '../assets/pallet-warehouse-mock/tertiary/cate-1036037.png'
import iconC1688_122262001 from '../assets/pallet-warehouse-mock/tertiary/cate-122262001.png'
import iconC1688_1036032 from '../assets/pallet-warehouse-mock/tertiary/cate-1036032.png'
import iconC1688_1033587 from '../assets/pallet-warehouse-mock/tertiary/cate-1033587.png'
import iconC1688_1033584 from '../assets/pallet-warehouse-mock/tertiary/cate-1033584.png'
import iconC1688_1036035 from '../assets/pallet-warehouse-mock/tertiary/cate-1036035.png'
import iconC1688_1036034 from '../assets/pallet-warehouse-mock/tertiary/cate-1036034.png'
import iconC1688_1036036 from '../assets/pallet-warehouse-mock/tertiary/cate-1036036.png'
import iconC1688_1033582 from '../assets/pallet-warehouse-mock/tertiary/cate-1033582.png'
import iconC1688_1033583 from '../assets/pallet-warehouse-mock/tertiary/cate-1033583.png'
import iconC1688_1033577 from '../assets/pallet-warehouse-mock/tertiary/cate-1033577.png'
import iconC1688_1036031 from '../assets/pallet-warehouse-mock/tertiary/cate-1036031.png'
import iconC1688_1033580 from '../assets/pallet-warehouse-mock/tertiary/cate-1033580.png'
import iconC1688_1033581 from '../assets/pallet-warehouse-mock/tertiary/cate-1033581.png'
import iconC1688_1033585 from '../assets/pallet-warehouse-mock/tertiary/cate-1033585.png'
import iconC1688_1033579 from '../assets/pallet-warehouse-mock/tertiary/cate-1033579.png'
import iconC1688_1033578 from '../assets/pallet-warehouse-mock/tertiary/cate-1033578.png'
import iconC1688_1033586 from '../assets/pallet-warehouse-mock/tertiary/cate-1033586.png'
import iconC1688_1048092 from '../assets/pallet-warehouse-mock/tertiary/cate-1048092.png'
import iconC1688_1048095 from '../assets/pallet-warehouse-mock/tertiary/cate-1048095.png'
import iconC1688_123118001 from '../assets/pallet-warehouse-mock/tertiary/cate-123118001.png'
import iconC1688_1048101 from '../assets/pallet-warehouse-mock/tertiary/cate-1048101.png'
import iconC1688_1048090 from '../assets/pallet-warehouse-mock/tertiary/cate-1048090.png'
import iconC1688_1048099 from '../assets/pallet-warehouse-mock/tertiary/cate-1048099.png'
import iconC1688_1048096 from '../assets/pallet-warehouse-mock/tertiary/cate-1048096.png'
import iconC1688_1048093 from '../assets/pallet-warehouse-mock/tertiary/cate-1048093.png'
import iconC1688_1048098 from '../assets/pallet-warehouse-mock/tertiary/cate-1048098.png'
import iconC1688_121806003 from '../assets/pallet-warehouse-mock/tertiary/cate-121806003.png'
import iconC1688_121868001 from '../assets/pallet-warehouse-mock/tertiary/cate-121868001.png'
import iconC1688_1048104 from '../assets/pallet-warehouse-mock/tertiary/cate-1048104.png'
import iconC1688_122108001 from '../assets/pallet-warehouse-mock/tertiary/cate-122108001.png'
import iconC1688_337 from '../assets/pallet-warehouse-mock/tertiary/cate-337.png'
import iconC1688_122110001 from '../assets/pallet-warehouse-mock/tertiary/cate-122110001.png'
import iconC1688_123122003 from '../assets/pallet-warehouse-mock/tertiary/cate-123122003.png'
import iconC1688_122094002 from '../assets/pallet-warehouse-mock/tertiary/cate-122094002.png'
import iconC1688_124516001 from '../assets/pallet-warehouse-mock/tertiary/cate-124516001.png'
import iconC1688_1044746 from '../assets/pallet-warehouse-mock/tertiary/cate-1044746.png'
import iconC1688_1045138 from '../assets/pallet-warehouse-mock/tertiary/cate-1045138.png'
import iconC1688_1048310 from '../assets/pallet-warehouse-mock/tertiary/cate-1048310.png'
import iconC1688_122080003 from '../assets/pallet-warehouse-mock/tertiary/cate-122080003.png'
import iconC1688_1048032 from '../assets/pallet-warehouse-mock/tertiary/cate-1048032.png'
import iconC1688_123162002 from '../assets/pallet-warehouse-mock/tertiary/cate-123162002.png'
import iconC1688_123184002 from '../assets/pallet-warehouse-mock/tertiary/cate-123184002.png'
import iconC1688_121912001 from '../assets/pallet-warehouse-mock/tertiary/cate-121912001.png'
import iconC1688_122102004 from '../assets/pallet-warehouse-mock/tertiary/cate-122102004.png'
import iconC1688_121908001 from '../assets/pallet-warehouse-mock/tertiary/cate-121908001.png'
import iconC1688_121910003 from '../assets/pallet-warehouse-mock/tertiary/cate-121910003.png'
import iconC1688_121910002 from '../assets/pallet-warehouse-mock/tertiary/cate-121910002.png'
import iconC1688_202154425 from '../assets/pallet-warehouse-mock/tertiary/cate-202154425.png'
import iconC1688_121910004 from '../assets/pallet-warehouse-mock/tertiary/cate-121910004.png'
import iconC1688_202149833 from '../assets/pallet-warehouse-mock/tertiary/cate-202149833.png'
import iconC1688_202147444 from '../assets/pallet-warehouse-mock/tertiary/cate-202147444.png'
import iconC1688_121896002 from '../assets/pallet-warehouse-mock/tertiary/cate-121896002.png'
import iconC1688_121894002 from '../assets/pallet-warehouse-mock/tertiary/cate-121894002.png'
import iconC1688_121888002 from '../assets/pallet-warehouse-mock/tertiary/cate-121888002.png'
import iconC1688_125470004 from '../assets/pallet-warehouse-mock/tertiary/cate-125470004.png'
import iconC1688_125296002 from '../assets/pallet-warehouse-mock/tertiary/cate-125296002.png'
import iconC1688_121884002 from '../assets/pallet-warehouse-mock/tertiary/cate-121884002.png'
import iconC1688_1808 from '../assets/pallet-warehouse-mock/tertiary/cate-1808.png'
import iconC1688_1033524 from '../assets/pallet-warehouse-mock/tertiary/cate-1033524.png'
import iconC1688_1035652 from '../assets/pallet-warehouse-mock/tertiary/cate-1035652.png'
import iconC1688_1044717 from '../assets/pallet-warehouse-mock/tertiary/cate-1044717.png'
import iconC1688_2041 from '../assets/pallet-warehouse-mock/tertiary/cate-2041.png'
import iconC1688_1033525 from '../assets/pallet-warehouse-mock/tertiary/cate-1033525.png'
import iconC1688_1033523 from '../assets/pallet-warehouse-mock/tertiary/cate-1033523.png'
import iconC1688_1044719 from '../assets/pallet-warehouse-mock/tertiary/cate-1044719.png'
import iconC1688_1037345 from '../assets/pallet-warehouse-mock/tertiary/cate-1037345.png'
import iconC1688_201867802 from '../assets/pallet-warehouse-mock/tertiary/cate-201867802.png'
import iconC1688_1048026 from '../assets/pallet-warehouse-mock/tertiary/cate-1048026.png'
import iconC1688_122240005 from '../assets/pallet-warehouse-mock/tertiary/cate-122240005.png'
import iconC1688_1044835 from '../assets/pallet-warehouse-mock/tertiary/cate-1044835.png'
import iconC1688_122234005 from '../assets/pallet-warehouse-mock/tertiary/cate-122234005.png'
import iconC1688_122218008 from '../assets/pallet-warehouse-mock/tertiary/cate-122218008.png'
import iconC1688_122262002 from '../assets/pallet-warehouse-mock/tertiary/cate-122262002.png'
import iconC1688_122230007 from '../assets/pallet-warehouse-mock/tertiary/cate-122230007.png'
import iconC1688_201585403 from '../assets/pallet-warehouse-mock/tertiary/cate-201585403.png'
import iconC1688_122220006 from '../assets/pallet-warehouse-mock/tertiary/cate-122220006.png'
import iconC1688_122232008 from '../assets/pallet-warehouse-mock/tertiary/cate-122232008.png'
import iconC1688_122230008 from '../assets/pallet-warehouse-mock/tertiary/cate-122230008.png'
import iconC1688_122228007 from '../assets/pallet-warehouse-mock/tertiary/cate-122228007.png'
import iconC1688_1044718 from '../assets/pallet-warehouse-mock/tertiary/cate-1044718.png'
import iconC1688_1044714 from '../assets/pallet-warehouse-mock/tertiary/cate-1044714.png'
import iconC1688_1044716 from '../assets/pallet-warehouse-mock/tertiary/cate-1044716.png'
import iconC1688_201914502 from '../assets/pallet-warehouse-mock/tertiary/cate-201914502.png'
import iconC1688_201898204 from '../assets/pallet-warehouse-mock/tertiary/cate-201898204.png'
import iconC1688_1044715 from '../assets/pallet-warehouse-mock/tertiary/cate-1044715.png'
import iconC1688_126128001 from '../assets/pallet-warehouse-mock/tertiary/cate-126128001.png'
import iconC1688_201900704 from '../assets/pallet-warehouse-mock/tertiary/cate-201900704.png'
import iconC1688_201774202 from '../assets/pallet-warehouse-mock/tertiary/cate-201774202.png'
import iconC1688_201925001 from '../assets/pallet-warehouse-mock/tertiary/cate-201925001.png'
import iconC1688_121886002 from '../assets/pallet-warehouse-mock/tertiary/cate-121886002.png'
import iconC1688_1048301 from '../assets/pallet-warehouse-mock/tertiary/cate-1048301.png'
import iconC1688_125290001 from '../assets/pallet-warehouse-mock/tertiary/cate-125290001.png'
import iconC1688_1048304 from '../assets/pallet-warehouse-mock/tertiary/cate-1048304.png'
import iconC1688_122198003 from '../assets/pallet-warehouse-mock/tertiary/cate-122198003.png'
import iconC1688_1044999 from '../assets/pallet-warehouse-mock/tertiary/cate-1044999.png'
import iconC1688_122224004 from '../assets/pallet-warehouse-mock/tertiary/cate-122224004.png'
import iconC1688_122260001 from '../assets/pallet-warehouse-mock/tertiary/cate-122260001.png'
import iconC1688_202053417 from '../assets/pallet-warehouse-mock/tertiary/cate-202053417.png'
import iconC1688_202152228 from '../assets/pallet-warehouse-mock/tertiary/cate-202152228.png'
import iconC1688_202059811 from '../assets/pallet-warehouse-mock/tertiary/cate-202059811.png'
import iconC1688_1044874 from '../assets/pallet-warehouse-mock/tertiary/cate-1044874.png'
import iconC1688_122200007 from '../assets/pallet-warehouse-mock/tertiary/cate-122200007.png'
import iconC1688_1044858 from '../assets/pallet-warehouse-mock/tertiary/cate-1044858.png'
import iconC1688_1044862 from '../assets/pallet-warehouse-mock/tertiary/cate-1044862.png'
import iconC1688_122246004 from '../assets/pallet-warehouse-mock/tertiary/cate-122246004.png'
import iconC1688_121846005 from '../assets/pallet-warehouse-mock/tertiary/cate-121846005.png'
import iconC1688_121870001 from '../assets/pallet-warehouse-mock/tertiary/cate-121870001.png'
import iconC1688_122230005 from '../assets/pallet-warehouse-mock/tertiary/cate-122230005.png'
import iconC1688_202057510 from '../assets/pallet-warehouse-mock/tertiary/cate-202057510.png'
import iconC1688_122252003 from '../assets/pallet-warehouse-mock/tertiary/cate-122252003.png'
import iconC1688_122260002 from '../assets/pallet-warehouse-mock/tertiary/cate-122260002.png'
import iconC1688_122230004 from '../assets/pallet-warehouse-mock/tertiary/cate-122230004.png'
import iconC1688_122258002 from '../assets/pallet-warehouse-mock/tertiary/cate-122258002.png'
import iconC1688_122200008 from '../assets/pallet-warehouse-mock/tertiary/cate-122200008.png'
import iconC1688_122206005 from '../assets/pallet-warehouse-mock/tertiary/cate-122206005.png'
import iconC1688_122208005 from '../assets/pallet-warehouse-mock/tertiary/cate-122208005.png'
import iconC1688_122240004 from '../assets/pallet-warehouse-mock/tertiary/cate-122240004.png'
import iconC1688_1048083 from '../assets/pallet-warehouse-mock/tertiary/cate-1048083.png'
import iconC1688_122134001 from '../assets/pallet-warehouse-mock/tertiary/cate-122134001.png'
import iconC1688_2051 from '../assets/pallet-warehouse-mock/tertiary/cate-2051.png'
import iconC1688_122084003 from '../assets/pallet-warehouse-mock/tertiary/cate-122084003.png'
import iconC1688_122116002 from '../assets/pallet-warehouse-mock/tertiary/cate-122116002.png'
import iconC1688_122120002 from '../assets/pallet-warehouse-mock/tertiary/cate-122120002.png'
import iconC1688_1044748 from '../assets/pallet-warehouse-mock/tertiary/cate-1044748.png'
import iconC1688_1044742 from '../assets/pallet-warehouse-mock/tertiary/cate-1044742.png'
import iconC1688_2028 from '../assets/pallet-warehouse-mock/tertiary/cate-2028.png'
import iconC1688_122118002 from '../assets/pallet-warehouse-mock/tertiary/cate-122118002.png'
import iconC1688_122118003 from '../assets/pallet-warehouse-mock/tertiary/cate-122118003.png'
import iconC1688_122078005 from '../assets/pallet-warehouse-mock/tertiary/cate-122078005.png'
import iconC1688_123176001 from '../assets/pallet-warehouse-mock/tertiary/cate-123176001.png'
import iconC1688_122126002 from '../assets/pallet-warehouse-mock/tertiary/cate-122126002.png'
import iconC1688_122124002 from '../assets/pallet-warehouse-mock/tertiary/cate-122124002.png'
import iconC1688_201867603 from '../assets/pallet-warehouse-mock/tertiary/cate-201867603.png'
import iconC1688_122132001 from '../assets/pallet-warehouse-mock/tertiary/cate-122132001.png'
import iconC1688_122086003 from '../assets/pallet-warehouse-mock/tertiary/cate-122086003.png'
import iconC1688_122108005 from '../assets/pallet-warehouse-mock/tertiary/cate-122108005.png'
import iconC1688_121890001 from '../assets/pallet-warehouse-mock/tertiary/cate-121890001.png'
import iconC1688_1033486 from '../assets/pallet-warehouse-mock/tertiary/cate-1033486.png'
import iconC1688_1048024 from '../assets/pallet-warehouse-mock/tertiary/cate-1048024.png'
import iconC1688_1033485 from '../assets/pallet-warehouse-mock/tertiary/cate-1033485.png'
import iconC1688_1048022 from '../assets/pallet-warehouse-mock/tertiary/cate-1048022.png'
import iconC1688_122204002 from '../assets/pallet-warehouse-mock/tertiary/cate-122204002.png'
import iconC1688_1048027 from '../assets/pallet-warehouse-mock/tertiary/cate-1048027.png'
import iconC1688_201960601 from '../assets/pallet-warehouse-mock/tertiary/cate-201960601.png'
import iconC1688_122234003 from '../assets/pallet-warehouse-mock/tertiary/cate-122234003.png'
import iconC1688_201611702 from '../assets/pallet-warehouse-mock/tertiary/cate-201611702.png'
import iconC1688_1033464 from '../assets/pallet-warehouse-mock/tertiary/cate-1033464.png'
import iconC1688_1033463 from '../assets/pallet-warehouse-mock/tertiary/cate-1033463.png'
import iconC1688_201920801 from '../assets/pallet-warehouse-mock/tertiary/cate-201920801.png'
import iconC1688_1041589 from '../assets/pallet-warehouse-mock/tertiary/cate-1041589.png'
import iconC1688_201920901 from '../assets/pallet-warehouse-mock/tertiary/cate-201920901.png'
import iconC1688_201920701 from '../assets/pallet-warehouse-mock/tertiary/cate-201920701.png'
import iconC1688_201913903 from '../assets/pallet-warehouse-mock/tertiary/cate-201913903.png'
import iconC1688_201919302 from '../assets/pallet-warehouse-mock/tertiary/cate-201919302.png'
import iconC1688_1033460 from '../assets/pallet-warehouse-mock/tertiary/cate-1033460.png'
import iconC1688_201921001 from '../assets/pallet-warehouse-mock/tertiary/cate-201921001.png'
import iconC1688_201919603 from '../assets/pallet-warehouse-mock/tertiary/cate-201919603.png'
import iconC1688_1033462 from '../assets/pallet-warehouse-mock/tertiary/cate-1033462.png'
import iconC1688_201930104 from '../assets/pallet-warehouse-mock/tertiary/cate-201930104.png'
import iconC1688_201916503 from '../assets/pallet-warehouse-mock/tertiary/cate-201916503.png'
import iconC1688_201915102 from '../assets/pallet-warehouse-mock/tertiary/cate-201915102.png'
import iconC1688_201915306 from '../assets/pallet-warehouse-mock/tertiary/cate-201915306.png'
import iconC1688_1033456 from '../assets/pallet-warehouse-mock/tertiary/cate-1033456.png'
import iconC1688_1031746 from '../assets/pallet-warehouse-mock/tertiary/cate-1031746.png'
import iconC1688_1033459 from '../assets/pallet-warehouse-mock/tertiary/cate-1033459.png'
import iconC1688_1033458 from '../assets/pallet-warehouse-mock/tertiary/cate-1033458.png'
import iconC1688_121874001 from '../assets/pallet-warehouse-mock/tertiary/cate-121874001.png'
import iconC1688_1033454 from '../assets/pallet-warehouse-mock/tertiary/cate-1033454.png'
import iconC1688_1033455 from '../assets/pallet-warehouse-mock/tertiary/cate-1033455.png'
import iconC1688_1033457 from '../assets/pallet-warehouse-mock/tertiary/cate-1033457.png'
import iconC1688_123186001 from '../assets/pallet-warehouse-mock/tertiary/cate-123186001.png'
import iconC1688_1045018 from '../assets/pallet-warehouse-mock/tertiary/cate-1045018.png'
import iconC1688_1033559 from '../assets/pallet-warehouse-mock/tertiary/cate-1033559.png'
import iconC1688_1033554 from '../assets/pallet-warehouse-mock/tertiary/cate-1033554.png'
import iconC1688_1033557 from '../assets/pallet-warehouse-mock/tertiary/cate-1033557.png'
import iconC1688_1033550 from '../assets/pallet-warehouse-mock/tertiary/cate-1033550.png'
import iconC1688_1033560 from '../assets/pallet-warehouse-mock/tertiary/cate-1033560.png'
import iconC1688_1033552 from '../assets/pallet-warehouse-mock/tertiary/cate-1033552.png'
import iconC1688_1033551 from '../assets/pallet-warehouse-mock/tertiary/cate-1033551.png'
import iconC1688_1033553 from '../assets/pallet-warehouse-mock/tertiary/cate-1033553.png'
import iconC1688_1033556 from '../assets/pallet-warehouse-mock/tertiary/cate-1033556.png'
import iconC1688_1033558 from '../assets/pallet-warehouse-mock/tertiary/cate-1033558.png'
import iconC1688_1033555 from '../assets/pallet-warehouse-mock/tertiary/cate-1033555.png'
import iconC1688_121896003 from '../assets/pallet-warehouse-mock/tertiary/cate-121896003.png'
import iconC1688_121914001 from '../assets/pallet-warehouse-mock/tertiary/cate-121914001.png'
import iconC1688_122246002 from '../assets/pallet-warehouse-mock/tertiary/cate-122246002.png'
import iconC1688_1043186 from '../assets/pallet-warehouse-mock/tertiary/cate-1043186.png'
import iconC1688_121882003 from '../assets/pallet-warehouse-mock/tertiary/cate-121882003.png'
import iconC1688_121882004 from '../assets/pallet-warehouse-mock/tertiary/cate-121882004.png'
import iconC1688_121882005 from '../assets/pallet-warehouse-mock/tertiary/cate-121882005.png'
import iconC1688_121914002 from '../assets/pallet-warehouse-mock/tertiary/cate-121914002.png'
import iconC1688_121886003 from '../assets/pallet-warehouse-mock/tertiary/cate-121886003.png'
import iconC1688_121878002 from '../assets/pallet-warehouse-mock/tertiary/cate-121878002.png'
import iconC1688_122652001 from '../assets/pallet-warehouse-mock/tertiary/cate-122652001.png'
import iconC1688_1044744 from '../assets/pallet-warehouse-mock/tertiary/cate-1044744.png'
import iconC1688_1033461 from '../assets/pallet-warehouse-mock/tertiary/cate-1033461.png'
import iconC1688_122658001 from '../assets/pallet-warehouse-mock/tertiary/cate-122658001.png'
import iconC1688_122656001 from '../assets/pallet-warehouse-mock/tertiary/cate-122656001.png'
import iconC1688_122634002 from '../assets/pallet-warehouse-mock/tertiary/cate-122634002.png'
import iconC1688_122660001 from '../assets/pallet-warehouse-mock/tertiary/cate-122660001.png'
import iconC1688_1044812 from '../assets/pallet-warehouse-mock/tertiary/cate-1044812.png'
import iconC1688_122248003 from '../assets/pallet-warehouse-mock/tertiary/cate-122248003.png'
import iconC1688_121832006 from '../assets/pallet-warehouse-mock/tertiary/cate-121832006.png'
import iconC1688_122198004 from '../assets/pallet-warehouse-mock/tertiary/cate-122198004.png'
import iconC1688_122232006 from '../assets/pallet-warehouse-mock/tertiary/cate-122232006.png'
import iconC1688_122230006 from '../assets/pallet-warehouse-mock/tertiary/cate-122230006.png'
import iconC1688_122208006 from '../assets/pallet-warehouse-mock/tertiary/cate-122208006.png'
import iconC1688_1033503 from '../assets/pallet-warehouse-mock/tertiary/cate-1033503.png'
import iconC1688_1044795 from '../assets/pallet-warehouse-mock/tertiary/cate-1044795.png'
import iconC1688_121876001 from '../assets/pallet-warehouse-mock/tertiary/cate-121876001.png'
import iconC1688_2048 from '../assets/pallet-warehouse-mock/tertiary/cate-2048.png'
import iconC1688_1033465 from '../assets/pallet-warehouse-mock/tertiary/cate-1033465.png'
import iconC1688_1821 from '../assets/pallet-warehouse-mock/tertiary/cate-1821.png'
import iconC1688_2053 from '../assets/pallet-warehouse-mock/tertiary/cate-2053.png'
import iconC1688_1044865 from '../assets/pallet-warehouse-mock/tertiary/cate-1044865.png'
import iconC1688_1044875 from '../assets/pallet-warehouse-mock/tertiary/cate-1044875.png'
import iconC1688_1044788 from '../assets/pallet-warehouse-mock/tertiary/cate-1044788.png'
import iconC1688_122196006 from '../assets/pallet-warehouse-mock/tertiary/cate-122196006.png'
import iconC1688_122218010 from '../assets/pallet-warehouse-mock/tertiary/cate-122218010.png'
import iconC1688_122246005 from '../assets/pallet-warehouse-mock/tertiary/cate-122246005.png'
import iconC1688_122222003 from '../assets/pallet-warehouse-mock/tertiary/cate-122222003.png'
import iconC1688_122218009 from '../assets/pallet-warehouse-mock/tertiary/cate-122218009.png'
import iconC1688_122230009 from '../assets/pallet-warehouse-mock/tertiary/cate-122230009.png'
import iconC1688_122216006 from '../assets/pallet-warehouse-mock/tertiary/cate-122216006.png'
import iconC1688_122236002 from '../assets/pallet-warehouse-mock/tertiary/cate-122236002.png'
import iconC1688_122268001 from '../assets/pallet-warehouse-mock/tertiary/cate-122268001.png'
import iconC1688_1033478 from '../assets/pallet-warehouse-mock/tertiary/cate-1033478.png'
import iconC1688_122116001 from '../assets/pallet-warehouse-mock/tertiary/cate-122116001.png'
import iconC1688_122098002 from '../assets/pallet-warehouse-mock/tertiary/cate-122098002.png'
import iconC1688_122082003 from '../assets/pallet-warehouse-mock/tertiary/cate-122082003.png'
import iconC1688_122122001 from '../assets/pallet-warehouse-mock/tertiary/cate-122122001.png'
import iconC1688_122120001 from '../assets/pallet-warehouse-mock/tertiary/cate-122120001.png'
import iconC1688_1204 from '../assets/pallet-warehouse-mock/tertiary/cate-1204.png'
import iconC1688_122082002 from '../assets/pallet-warehouse-mock/tertiary/cate-122082002.png'
import iconC1688_122108003 from '../assets/pallet-warehouse-mock/tertiary/cate-122108003.png'
import iconC1688_122094003 from '../assets/pallet-warehouse-mock/tertiary/cate-122094003.png'
import iconC1688_122092002 from '../assets/pallet-warehouse-mock/tertiary/cate-122092002.png'
import iconC1688_122102002 from '../assets/pallet-warehouse-mock/tertiary/cate-122102002.png'
import iconC1688_122118001 from '../assets/pallet-warehouse-mock/tertiary/cate-122118001.png'
import iconC1688_122114001 from '../assets/pallet-warehouse-mock/tertiary/cate-122114001.png'
import iconC1688_122112002 from '../assets/pallet-warehouse-mock/tertiary/cate-122112002.png'
import iconC1688_1044781 from '../assets/pallet-warehouse-mock/tertiary/cate-1044781.png'
import iconC1688_1044783 from '../assets/pallet-warehouse-mock/tertiary/cate-1044783.png'
import iconC1688_1044782 from '../assets/pallet-warehouse-mock/tertiary/cate-1044782.png'
import iconC1688_1044784 from '../assets/pallet-warehouse-mock/tertiary/cate-1044784.png'
import iconC1688_1033477 from '../assets/pallet-warehouse-mock/tertiary/cate-1033477.png'
import iconC1688_1044648 from '../assets/pallet-warehouse-mock/tertiary/cate-1044648.png'
import iconC1688_1044644 from '../assets/pallet-warehouse-mock/tertiary/cate-1044644.png'
import iconC1688_2032 from '../assets/pallet-warehouse-mock/tertiary/cate-2032.png'
import iconC1688_1044646 from '../assets/pallet-warehouse-mock/tertiary/cate-1044646.png'
import iconC1688_202158215 from '../assets/pallet-warehouse-mock/tertiary/cate-202158215.png'
import iconC1688_202149539 from '../assets/pallet-warehouse-mock/tertiary/cate-202149539.png'
import iconC1688_202150036 from '../assets/pallet-warehouse-mock/tertiary/cate-202150036.png'
import iconC1688_202148640 from '../assets/pallet-warehouse-mock/tertiary/cate-202148640.png'
import iconC1688_202157913 from '../assets/pallet-warehouse-mock/tertiary/cate-202157913.png'
import iconC1688_202145950 from '../assets/pallet-warehouse-mock/tertiary/cate-202145950.png'
import iconC1688_202150446 from '../assets/pallet-warehouse-mock/tertiary/cate-202150446.png'
import iconC1688_202147350 from '../assets/pallet-warehouse-mock/tertiary/cate-202147350.png'
import iconC1688_202153027 from '../assets/pallet-warehouse-mock/tertiary/cate-202153027.png'
import iconC1688_202159316 from '../assets/pallet-warehouse-mock/tertiary/cate-202159316.png'
import iconC1688_202156022 from '../assets/pallet-warehouse-mock/tertiary/cate-202156022.png'
import iconC1688_1044786 from '../assets/pallet-warehouse-mock/tertiary/cate-1044786.png'
import iconC1688_1044843 from '../assets/pallet-warehouse-mock/tertiary/cate-1044843.png'
import iconC1688_121910001 from '../assets/pallet-warehouse-mock/tertiary/cate-121910001.png'
import iconC1688_1828 from '../assets/pallet-warehouse-mock/tertiary/cate-1828.png'
import iconC1688_2027 from '../assets/pallet-warehouse-mock/tertiary/cate-2027.png'
import iconC1688_1044879 from '../assets/pallet-warehouse-mock/tertiary/cate-1044879.png'
import iconC1688_1044881 from '../assets/pallet-warehouse-mock/tertiary/cate-1044881.png'
import iconC1688_1044878 from '../assets/pallet-warehouse-mock/tertiary/cate-1044878.png'
import iconC1688_1044880 from '../assets/pallet-warehouse-mock/tertiary/cate-1044880.png'
import iconC1688_1820 from '../assets/pallet-warehouse-mock/tertiary/cate-1820.png'
import iconC1688_1818 from '../assets/pallet-warehouse-mock/tertiary/cate-1818.png'
import iconC1688_1044787 from '../assets/pallet-warehouse-mock/tertiary/cate-1044787.png'
import iconC1688_1044792 from '../assets/pallet-warehouse-mock/tertiary/cate-1044792.png'
import iconC1688_1044791 from '../assets/pallet-warehouse-mock/tertiary/cate-1044791.png'
import iconC1688_1044789 from '../assets/pallet-warehouse-mock/tertiary/cate-1044789.png'
import iconC1688_1044790 from '../assets/pallet-warehouse-mock/tertiary/cate-1044790.png'
import iconC1688_1044883 from '../assets/pallet-warehouse-mock/tertiary/cate-1044883.png'
import iconC1688_201890104 from '../assets/pallet-warehouse-mock/tertiary/cate-201890104.png'
import iconC1688_1044885 from '../assets/pallet-warehouse-mock/tertiary/cate-1044885.png'
import iconC1688_1044884 from '../assets/pallet-warehouse-mock/tertiary/cate-1044884.png'
import iconC1688_1814 from '../assets/pallet-warehouse-mock/tertiary/cate-1814.png'
import iconC1688_1045017 from '../assets/pallet-warehouse-mock/tertiary/cate-1045017.png'
import iconC1688_127394011 from '../assets/pallet-warehouse-mock/tertiary/cate-127394011.png'
import iconC1688_2047 from '../assets/pallet-warehouse-mock/tertiary/cate-2047.png'
import iconC1688_122114003 from '../assets/pallet-warehouse-mock/tertiary/cate-122114003.png'
import iconC1688_2052 from '../assets/pallet-warehouse-mock/tertiary/cate-2052.png'
import iconC1688_126508002 from '../assets/pallet-warehouse-mock/tertiary/cate-126508002.png'
import iconC1688_1044738 from '../assets/pallet-warehouse-mock/tertiary/cate-1044738.png'
import iconC1688_1044736 from '../assets/pallet-warehouse-mock/tertiary/cate-1044736.png'
import iconC1688_2002 from '../assets/pallet-warehouse-mock/tertiary/cate-2002.png'
import iconC1688_1033452 from '../assets/pallet-warehouse-mock/tertiary/cate-1033452.png'
import iconC1688_10538 from '../assets/pallet-warehouse-mock/tertiary/cate-10538.png'
import iconC1688_10539 from '../assets/pallet-warehouse-mock/tertiary/cate-10539.png'
import iconC1688_1043766 from '../assets/pallet-warehouse-mock/tertiary/cate-1043766.png'
import iconC1688_125278007 from '../assets/pallet-warehouse-mock/tertiary/cate-125278007.png'
import iconC1688_125274009 from '../assets/pallet-warehouse-mock/tertiary/cate-125274009.png'
import iconC1688_125264016 from '../assets/pallet-warehouse-mock/tertiary/cate-125264016.png'
import iconC1688_201306809 from '../assets/pallet-warehouse-mock/tertiary/cate-201306809.png'
import iconC1688_125066002 from '../assets/pallet-warehouse-mock/tertiary/cate-125066002.png'
import iconC1688_1046733 from '../assets/pallet-warehouse-mock/tertiary/cate-1046733.png'
import iconC1688_10288 from '../assets/pallet-warehouse-mock/tertiary/cate-10288.png'
import iconC1688_1041768 from '../assets/pallet-warehouse-mock/tertiary/cate-1041768.png'
import iconC1688_201156803 from '../assets/pallet-warehouse-mock/tertiary/cate-201156803.png'
import iconC1688_201161705 from '../assets/pallet-warehouse-mock/tertiary/cate-201161705.png'
import iconC1688_201307602 from '../assets/pallet-warehouse-mock/tertiary/cate-201307602.png'
import iconC1688_1046724 from '../assets/pallet-warehouse-mock/tertiary/cate-1046724.png'
import iconC1688_122200006 from '../assets/pallet-warehouse-mock/tertiary/cate-122200006.png'
import iconC1688_1032764 from '../assets/pallet-warehouse-mock/tertiary/cate-1032764.png'
import iconC1688_125066001 from '../assets/pallet-warehouse-mock/tertiary/cate-125066001.png'
import iconC1688_1042957 from '../assets/pallet-warehouse-mock/tertiary/cate-1042957.png'
import iconC1688_201158007 from '../assets/pallet-warehouse-mock/tertiary/cate-201158007.png'
import iconC1688_201539102 from '../assets/pallet-warehouse-mock/tertiary/cate-201539102.png'
import iconC1688_1046723 from '../assets/pallet-warehouse-mock/tertiary/cate-1046723.png'
import iconC1688_201310304 from '../assets/pallet-warehouse-mock/tertiary/cate-201310304.png'
import iconC1688_1046727 from '../assets/pallet-warehouse-mock/tertiary/cate-1046727.png'
import iconC1688_125748002 from '../assets/pallet-warehouse-mock/tertiary/cate-125748002.png'
import iconC1688_201354344 from '../assets/pallet-warehouse-mock/tertiary/cate-201354344.png'
import iconC1688_201270892 from '../assets/pallet-warehouse-mock/tertiary/cate-201270892.png'
import iconC1688_201303111 from '../assets/pallet-warehouse-mock/tertiary/cate-201303111.png'
import iconC1688_122980005 from '../assets/pallet-warehouse-mock/tertiary/cate-122980005.png'
import iconC1688_201304407 from '../assets/pallet-warehouse-mock/tertiary/cate-201304407.png'
import iconC1688_1046725 from '../assets/pallet-warehouse-mock/tertiary/cate-1046725.png'
import iconC1688_201302305 from '../assets/pallet-warehouse-mock/tertiary/cate-201302305.png'
import iconC1688_201305110 from '../assets/pallet-warehouse-mock/tertiary/cate-201305110.png'
import iconC1688_1045278 from '../assets/pallet-warehouse-mock/tertiary/cate-1045278.png'
import iconC1688_201308309 from '../assets/pallet-warehouse-mock/tertiary/cate-201308309.png'
import iconC1688_201971804 from '../assets/pallet-warehouse-mock/tertiary/cate-201971804.png'
import iconC1688_202028104 from '../assets/pallet-warehouse-mock/tertiary/cate-202028104.png'
import iconC1688_201303112 from '../assets/pallet-warehouse-mock/tertiary/cate-201303112.png'
import iconC1688_201357549 from '../assets/pallet-warehouse-mock/tertiary/cate-201357549.png'
import iconC1688_201309510 from '../assets/pallet-warehouse-mock/tertiary/cate-201309510.png'
import iconC1688_202042802 from '../assets/pallet-warehouse-mock/tertiary/cate-202042802.png'
import iconC1688_202046303 from '../assets/pallet-warehouse-mock/tertiary/cate-202046303.png'
import iconC1688_201310105 from '../assets/pallet-warehouse-mock/tertiary/cate-201310105.png'
import iconC1688_202031908 from '../assets/pallet-warehouse-mock/tertiary/cate-202031908.png'
import iconC1688_202048402 from '../assets/pallet-warehouse-mock/tertiary/cate-202048402.png'
import iconC1688_202046002 from '../assets/pallet-warehouse-mock/tertiary/cate-202046002.png'
import iconC1688_201306304 from '../assets/pallet-warehouse-mock/tertiary/cate-201306304.png'
import iconC1688_201659002 from '../assets/pallet-warehouse-mock/tertiary/cate-201659002.png'
import iconC1688_201356611 from '../assets/pallet-warehouse-mock/tertiary/cate-201356611.png'
import iconC1688_1043769 from '../assets/pallet-warehouse-mock/tertiary/cate-1043769.png'
import iconC1688_1043770 from '../assets/pallet-warehouse-mock/tertiary/cate-1043770.png'
import iconC1688_1043767 from '../assets/pallet-warehouse-mock/tertiary/cate-1043767.png'
import iconC1688_125752001 from '../assets/pallet-warehouse-mock/tertiary/cate-125752001.png'
import iconC1688_1048037 from '../assets/pallet-warehouse-mock/tertiary/cate-1048037.png'
import iconC1688_201332413 from '../assets/pallet-warehouse-mock/tertiary/cate-201332413.png'
import iconC1688_125740004 from '../assets/pallet-warehouse-mock/tertiary/cate-125740004.png'
import iconC1688_1043768 from '../assets/pallet-warehouse-mock/tertiary/cate-1043768.png'
import iconC1688_122532003 from '../assets/pallet-warehouse-mock/tertiary/cate-122532003.png'
import iconC1688_122574003 from '../assets/pallet-warehouse-mock/tertiary/cate-122574003.png'
import iconC1688_201353412 from '../assets/pallet-warehouse-mock/tertiary/cate-201353412.png'
import iconC1688_122320008 from '../assets/pallet-warehouse-mock/tertiary/cate-122320008.png'
import iconC1688_122214006 from '../assets/pallet-warehouse-mock/tertiary/cate-122214006.png'
import iconC1688_201302809 from '../assets/pallet-warehouse-mock/tertiary/cate-201302809.png'
import iconC1688_1037297 from '../assets/pallet-warehouse-mock/tertiary/cate-1037297.png'
import iconC1688_201339013 from '../assets/pallet-warehouse-mock/tertiary/cate-201339013.png'
import iconC1688_201306305 from '../assets/pallet-warehouse-mock/tertiary/cate-201306305.png'
import iconC1688_123608001 from '../assets/pallet-warehouse-mock/tertiary/cate-123608001.png'
import iconC1688_121536009 from '../assets/pallet-warehouse-mock/tertiary/cate-121536009.png'
import iconC1688_201829809 from '../assets/pallet-warehouse-mock/tertiary/cate-201829809.png'
import iconC1688_201305910 from '../assets/pallet-warehouse-mock/tertiary/cate-201305910.png'
import iconC1688_125086004 from '../assets/pallet-warehouse-mock/tertiary/cate-125086004.png'
import iconC1688_201331711 from '../assets/pallet-warehouse-mock/tertiary/cate-201331711.png'
import iconC1688_201960904 from '../assets/pallet-warehouse-mock/tertiary/cate-201960904.png'
import iconC1688_125742003 from '../assets/pallet-warehouse-mock/tertiary/cate-125742003.png'
import iconC1688_201302011 from '../assets/pallet-warehouse-mock/tertiary/cate-201302011.png'
import iconC1688_201304309 from '../assets/pallet-warehouse-mock/tertiary/cate-201304309.png'
import iconC1688_124262015 from '../assets/pallet-warehouse-mock/tertiary/cate-124262015.png'
import iconC1688_10294 from '../assets/pallet-warehouse-mock/tertiary/cate-10294.png'
import iconC1688_201308708 from '../assets/pallet-warehouse-mock/tertiary/cate-201308708.png'
import iconC1688_201964603 from '../assets/pallet-warehouse-mock/tertiary/cate-201964603.png'
import iconC1688_201979304 from '../assets/pallet-warehouse-mock/tertiary/cate-201979304.png'
import iconC1688_201979303 from '../assets/pallet-warehouse-mock/tertiary/cate-201979303.png'
import iconC1688_1045276 from '../assets/pallet-warehouse-mock/tertiary/cate-1045276.png'
import iconC1688_201979804 from '../assets/pallet-warehouse-mock/tertiary/cate-201979804.png'
import iconC1688_201302213 from '../assets/pallet-warehouse-mock/tertiary/cate-201302213.png'
import iconC1688_121548007 from '../assets/pallet-warehouse-mock/tertiary/cate-121548007.png'
import iconC1688_201900105 from '../assets/pallet-warehouse-mock/tertiary/cate-201900105.png'
import iconC1688_201979902 from '../assets/pallet-warehouse-mock/tertiary/cate-201979902.png'
import iconC1688_201306211 from '../assets/pallet-warehouse-mock/tertiary/cate-201306211.png'
import iconC1688_201986204 from '../assets/pallet-warehouse-mock/tertiary/cate-201986204.png'
import iconC1688_201981403 from '../assets/pallet-warehouse-mock/tertiary/cate-201981403.png'
import iconC1688_201960407 from '../assets/pallet-warehouse-mock/tertiary/cate-201960407.png'
import iconC1688_201982205 from '../assets/pallet-warehouse-mock/tertiary/cate-201982205.png'
import iconC1688_201301309 from '../assets/pallet-warehouse-mock/tertiary/cate-201301309.png'
import iconC1688_202049901 from '../assets/pallet-warehouse-mock/tertiary/cate-202049901.png'
import iconC1688_202049801 from '../assets/pallet-warehouse-mock/tertiary/cate-202049801.png'
import iconC1688_1043777 from '../assets/pallet-warehouse-mock/tertiary/cate-1043777.png'
import iconC1688_1032719 from '../assets/pallet-warehouse-mock/tertiary/cate-1032719.png'
import iconC1688_1031741 from '../assets/pallet-warehouse-mock/tertiary/cate-1031741.png'
import iconC1688_10299 from '../assets/pallet-warehouse-mock/tertiary/cate-10299.png'
import iconC1688_122148001 from '../assets/pallet-warehouse-mock/tertiary/cate-122148001.png'
import iconC1688_122164001 from '../assets/pallet-warehouse-mock/tertiary/cate-122164001.png'
import iconC1688_122158001 from '../assets/pallet-warehouse-mock/tertiary/cate-122158001.png'
import iconC1688_1043778 from '../assets/pallet-warehouse-mock/tertiary/cate-1043778.png'
import iconC1688_122620004 from '../assets/pallet-warehouse-mock/tertiary/cate-122620004.png'
import iconC1688_1043773 from '../assets/pallet-warehouse-mock/tertiary/cate-1043773.png'
import iconC1688_1032725 from '../assets/pallet-warehouse-mock/tertiary/cate-1032725.png'
import iconC1688_122358004 from '../assets/pallet-warehouse-mock/tertiary/cate-122358004.png'
import iconC1688_122150002 from '../assets/pallet-warehouse-mock/tertiary/cate-122150002.png'
import iconC1688_201339413 from '../assets/pallet-warehouse-mock/tertiary/cate-201339413.png'
import iconC1688_122164002 from '../assets/pallet-warehouse-mock/tertiary/cate-122164002.png'
import iconC1688_122596002 from '../assets/pallet-warehouse-mock/tertiary/cate-122596002.png'
import iconC1688_124734032 from '../assets/pallet-warehouse-mock/tertiary/cate-124734032.png'
import iconC1688_1035991 from '../assets/pallet-warehouse-mock/tertiary/cate-1035991.png'
import iconC1688_122384003 from '../assets/pallet-warehouse-mock/tertiary/cate-122384003.png'
import iconC1688_122656002 from '../assets/pallet-warehouse-mock/tertiary/cate-122656002.png'
import iconC1688_201638557 from '../assets/pallet-warehouse-mock/tertiary/cate-201638557.png'
import iconC1688_122170001 from '../assets/pallet-warehouse-mock/tertiary/cate-122170001.png'
import iconC1688_127746003 from '../assets/pallet-warehouse-mock/tertiary/cate-127746003.png'
import iconC1688_125728003 from '../assets/pallet-warehouse-mock/tertiary/cate-125728003.png'
import iconC1688_122322006 from '../assets/pallet-warehouse-mock/tertiary/cate-122322006.png'
import iconC1688_201625801 from '../assets/pallet-warehouse-mock/tertiary/cate-201625801.png'
import iconC1688_125748003 from '../assets/pallet-warehouse-mock/tertiary/cate-125748003.png'
import iconC1688_127772002 from '../assets/pallet-warehouse-mock/tertiary/cate-127772002.png'
import iconC1688_1038547 from '../assets/pallet-warehouse-mock/tertiary/cate-1038547.png'
import iconC1688_127740004 from '../assets/pallet-warehouse-mock/tertiary/cate-127740004.png'
import iconC1688_201515402 from '../assets/pallet-warehouse-mock/tertiary/cate-201515402.png'
import iconC1688_201619002 from '../assets/pallet-warehouse-mock/tertiary/cate-201619002.png'
import iconC1688_122630002 from '../assets/pallet-warehouse-mock/tertiary/cate-122630002.png'
import iconC1688_201997202 from '../assets/pallet-warehouse-mock/tertiary/cate-201997202.png'
import iconC1688_201681513 from '../assets/pallet-warehouse-mock/tertiary/cate-201681513.png'
import iconC1688_124736042 from '../assets/pallet-warehouse-mock/tertiary/cate-124736042.png'
import iconC1688_201309725 from '../assets/pallet-warehouse-mock/tertiary/cate-201309725.png'
import iconC1688_201897001 from '../assets/pallet-warehouse-mock/tertiary/cate-201897001.png'
import iconC1688_201220210 from '../assets/pallet-warehouse-mock/tertiary/cate-201220210.png'
import iconC1688_201834302 from '../assets/pallet-warehouse-mock/tertiary/cate-201834302.png'
import iconC1688_201902801 from '../assets/pallet-warehouse-mock/tertiary/cate-201902801.png'
import iconC1688_201222008 from '../assets/pallet-warehouse-mock/tertiary/cate-201222008.png'
import iconC1688_201835201 from '../assets/pallet-warehouse-mock/tertiary/cate-201835201.png'
import iconC1688_201614305 from '../assets/pallet-warehouse-mock/tertiary/cate-201614305.png'
import iconC1688_201615903 from '../assets/pallet-warehouse-mock/tertiary/cate-201615903.png'
import iconC1688_201626001 from '../assets/pallet-warehouse-mock/tertiary/cate-201626001.png'
import iconC1688_201229108 from '../assets/pallet-warehouse-mock/tertiary/cate-201229108.png'
import iconC1688_201227511 from '../assets/pallet-warehouse-mock/tertiary/cate-201227511.png'
import iconC1688_201656402 from '../assets/pallet-warehouse-mock/tertiary/cate-201656402.png'
import iconC1688_124746023 from '../assets/pallet-warehouse-mock/tertiary/cate-124746023.png'
import iconC1688_201975704 from '../assets/pallet-warehouse-mock/tertiary/cate-201975704.png'
import iconC1688_201632952 from '../assets/pallet-warehouse-mock/tertiary/cate-201632952.png'
import iconC1688_202045403 from '../assets/pallet-warehouse-mock/tertiary/cate-202045403.png'
import iconC1688_201615702 from '../assets/pallet-warehouse-mock/tertiary/cate-201615702.png'
import iconC1688_201975703 from '../assets/pallet-warehouse-mock/tertiary/cate-201975703.png'
import iconC1688_201973104 from '../assets/pallet-warehouse-mock/tertiary/cate-201973104.png'
import iconC1688_201305703 from '../assets/pallet-warehouse-mock/tertiary/cate-201305703.png'
import iconC1688_201688401 from '../assets/pallet-warehouse-mock/tertiary/cate-201688401.png'
import iconC1688_201638656 from '../assets/pallet-warehouse-mock/tertiary/cate-201638656.png'
import iconC1688_201618903 from '../assets/pallet-warehouse-mock/tertiary/cate-201618903.png'
import iconC1688_201841605 from '../assets/pallet-warehouse-mock/tertiary/cate-201841605.png'
import iconC1688_201955006 from '../assets/pallet-warehouse-mock/tertiary/cate-201955006.png'
import iconC1688_201623902 from '../assets/pallet-warehouse-mock/tertiary/cate-201623902.png'
import iconC1688_201979805 from '../assets/pallet-warehouse-mock/tertiary/cate-201979805.png'
import iconC1688_201997702 from '../assets/pallet-warehouse-mock/tertiary/cate-201997702.png'
import iconC1688_201866001 from '../assets/pallet-warehouse-mock/tertiary/cate-201866001.png'
import iconC1688_201998401 from '../assets/pallet-warehouse-mock/tertiary/cate-201998401.png'
import iconC1688_201312701 from '../assets/pallet-warehouse-mock/tertiary/cate-201312701.png'
import iconC1688_122348007 from '../assets/pallet-warehouse-mock/tertiary/cate-122348007.png'
import iconC1688_201637455 from '../assets/pallet-warehouse-mock/tertiary/cate-201637455.png'
import iconC1688_201972905 from '../assets/pallet-warehouse-mock/tertiary/cate-201972905.png'
import iconC1688_201804005 from '../assets/pallet-warehouse-mock/tertiary/cate-201804005.png'
import iconC1688_201640948 from '../assets/pallet-warehouse-mock/tertiary/cate-201640948.png'
import iconC1688_201976606 from '../assets/pallet-warehouse-mock/tertiary/cate-201976606.png'
import iconC1688_201972303 from '../assets/pallet-warehouse-mock/tertiary/cate-201972303.png'
import iconC1688_201901502 from '../assets/pallet-warehouse-mock/tertiary/cate-201901502.png'
import iconC1688_201625202 from '../assets/pallet-warehouse-mock/tertiary/cate-201625202.png'
import iconC1688_202050001 from '../assets/pallet-warehouse-mock/tertiary/cate-202050001.png'
import iconC1688_201956009 from '../assets/pallet-warehouse-mock/tertiary/cate-201956009.png'
import iconC1688_201649301 from '../assets/pallet-warehouse-mock/tertiary/cate-201649301.png'
import iconC1688_202050101 from '../assets/pallet-warehouse-mock/tertiary/cate-202050101.png'
import iconC1688_202043102 from '../assets/pallet-warehouse-mock/tertiary/cate-202043102.png'
import iconC1688_202050201 from '../assets/pallet-warehouse-mock/tertiary/cate-202050201.png'
import iconC1688_1048288 from '../assets/pallet-warehouse-mock/tertiary/cate-1048288.png'
import iconC1688_125748004 from '../assets/pallet-warehouse-mock/tertiary/cate-125748004.png'
import iconC1688_1033562 from '../assets/pallet-warehouse-mock/tertiary/cate-1033562.png'
import iconC1688_125750004 from '../assets/pallet-warehouse-mock/tertiary/cate-125750004.png'
import iconC1688_127762002 from '../assets/pallet-warehouse-mock/tertiary/cate-127762002.png'
import iconC1688_1048289 from '../assets/pallet-warehouse-mock/tertiary/cate-1048289.png'
import iconC1688_201159304 from '../assets/pallet-warehouse-mock/tertiary/cate-201159304.png'
import iconC1688_122160001 from '../assets/pallet-warehouse-mock/tertiary/cate-122160001.png'
import iconC1688_127774003 from '../assets/pallet-warehouse-mock/tertiary/cate-127774003.png'
import iconC1688_121536005 from '../assets/pallet-warehouse-mock/tertiary/cate-121536005.png'
import iconC1688_201822203 from '../assets/pallet-warehouse-mock/tertiary/cate-201822203.png'
import iconC1688_201156605 from '../assets/pallet-warehouse-mock/tertiary/cate-201156605.png'
import iconC1688_201160005 from '../assets/pallet-warehouse-mock/tertiary/cate-201160005.png'
import iconC1688_125730004 from '../assets/pallet-warehouse-mock/tertiary/cate-125730004.png'
import iconC1688_201163304 from '../assets/pallet-warehouse-mock/tertiary/cate-201163304.png'
import iconC1688_201160403 from '../assets/pallet-warehouse-mock/tertiary/cate-201160403.png'
import iconC1688_127754003 from '../assets/pallet-warehouse-mock/tertiary/cate-127754003.png'
import iconC1688_201217809 from '../assets/pallet-warehouse-mock/tertiary/cate-201217809.png'
import iconC1688_201307603 from '../assets/pallet-warehouse-mock/tertiary/cate-201307603.png'
import iconC1688_201310207 from '../assets/pallet-warehouse-mock/tertiary/cate-201310207.png'
import iconC1688_122634003 from '../assets/pallet-warehouse-mock/tertiary/cate-122634003.png'
import iconC1688_201658802 from '../assets/pallet-warehouse-mock/tertiary/cate-201658802.png'
import iconC1688_201661002 from '../assets/pallet-warehouse-mock/tertiary/cate-201661002.png'
import iconC1688_201661501 from '../assets/pallet-warehouse-mock/tertiary/cate-201661501.png'
import iconC1688_201661301 from '../assets/pallet-warehouse-mock/tertiary/cate-201661301.png'
import iconC1688_201819803 from '../assets/pallet-warehouse-mock/tertiary/cate-201819803.png'
import iconC1688_201303113 from '../assets/pallet-warehouse-mock/tertiary/cate-201303113.png'
import iconC1688_201661401 from '../assets/pallet-warehouse-mock/tertiary/cate-201661401.png'
import iconC1688_202045803 from '../assets/pallet-warehouse-mock/tertiary/cate-202045803.png'
import iconC1688_201713701 from '../assets/pallet-warehouse-mock/tertiary/cate-201713701.png'
import iconC1688_122516002 from '../assets/pallet-warehouse-mock/tertiary/cate-122516002.png'
import iconC1688_122566001 from '../assets/pallet-warehouse-mock/tertiary/cate-122566001.png'
import iconC1688_122548002 from '../assets/pallet-warehouse-mock/tertiary/cate-122548002.png'
import iconC1688_122570001 from '../assets/pallet-warehouse-mock/tertiary/cate-122570001.png'
import iconC1688_122596001 from '../assets/pallet-warehouse-mock/tertiary/cate-122596001.png'
import iconC1688_122602001 from '../assets/pallet-warehouse-mock/tertiary/cate-122602001.png'
import iconC1688_122536002 from '../assets/pallet-warehouse-mock/tertiary/cate-122536002.png'
import iconC1688_122600001 from '../assets/pallet-warehouse-mock/tertiary/cate-122600001.png'
import iconC1688_122600002 from '../assets/pallet-warehouse-mock/tertiary/cate-122600002.png'
import iconC1688_122512005 from '../assets/pallet-warehouse-mock/tertiary/cate-122512005.png'
import iconC1688_122598001 from '../assets/pallet-warehouse-mock/tertiary/cate-122598001.png'
import iconC1688_122568001 from '../assets/pallet-warehouse-mock/tertiary/cate-122568001.png'
import iconC1688_201619402 from '../assets/pallet-warehouse-mock/tertiary/cate-201619402.png'
import iconC1688_1043771 from '../assets/pallet-warehouse-mock/tertiary/cate-1043771.png'
import iconC1688_122516004 from '../assets/pallet-warehouse-mock/tertiary/cate-122516004.png'
import iconC1688_201981903 from '../assets/pallet-warehouse-mock/tertiary/cate-201981903.png'
import iconC1688_122574002 from '../assets/pallet-warehouse-mock/tertiary/cate-122574002.png'
import iconC1688_201980004 from '../assets/pallet-warehouse-mock/tertiary/cate-201980004.png'
import iconC1688_125742004 from '../assets/pallet-warehouse-mock/tertiary/cate-125742004.png'
import iconC1688_201305704 from '../assets/pallet-warehouse-mock/tertiary/cate-201305704.png'
import iconC1688_202049302 from '../assets/pallet-warehouse-mock/tertiary/cate-202049302.png'
import iconC1688_202042903 from '../assets/pallet-warehouse-mock/tertiary/cate-202042903.png'
import iconC1688_121532005 from '../assets/pallet-warehouse-mock/tertiary/cate-121532005.png'
import iconC1688_125750003 from '../assets/pallet-warehouse-mock/tertiary/cate-125750003.png'
import iconC1688_201305807 from '../assets/pallet-warehouse-mock/tertiary/cate-201305807.png'
import iconC1688_1032716 from '../assets/pallet-warehouse-mock/tertiary/cate-1032716.png'
import iconC1688_121540006 from '../assets/pallet-warehouse-mock/tertiary/cate-121540006.png'
import iconC1688_201309511 from '../assets/pallet-warehouse-mock/tertiary/cate-201309511.png'
import iconC1688_121550001 from '../assets/pallet-warehouse-mock/tertiary/cate-121550001.png'
import iconC1688_201302014 from '../assets/pallet-warehouse-mock/tertiary/cate-201302014.png'
import iconC1688_125740003 from '../assets/pallet-warehouse-mock/tertiary/cate-125740003.png'
import iconC1688_201302412 from '../assets/pallet-warehouse-mock/tertiary/cate-201302412.png'
import iconC1688_201308709 from '../assets/pallet-warehouse-mock/tertiary/cate-201308709.png'
import iconC1688_201981301 from '../assets/pallet-warehouse-mock/tertiary/cate-201981301.png'
import iconC1688_1046722 from '../assets/pallet-warehouse-mock/tertiary/cate-1046722.png'
import iconC1688_201309406 from '../assets/pallet-warehouse-mock/tertiary/cate-201309406.png'
import iconC1688_125744003 from '../assets/pallet-warehouse-mock/tertiary/cate-125744003.png'
import iconC1688_201977102 from '../assets/pallet-warehouse-mock/tertiary/cate-201977102.png'
import iconC1688_201307506 from '../assets/pallet-warehouse-mock/tertiary/cate-201307506.png'
import iconC1688_201302511 from '../assets/pallet-warehouse-mock/tertiary/cate-201302511.png'
import iconC1688_201973503 from '../assets/pallet-warehouse-mock/tertiary/cate-201973503.png'
import iconC1688_201305113 from '../assets/pallet-warehouse-mock/tertiary/cate-201305113.png'
import iconC1688_201960803 from '../assets/pallet-warehouse-mock/tertiary/cate-201960803.png'
import iconC1688_201973505 from '../assets/pallet-warehouse-mock/tertiary/cate-201973505.png'
import iconC1688_202051101 from '../assets/pallet-warehouse-mock/tertiary/cate-202051101.png'
import iconC1688_201960903 from '../assets/pallet-warehouse-mock/tertiary/cate-201960903.png'
import iconC1688_201979802 from '../assets/pallet-warehouse-mock/tertiary/cate-201979802.png'
import iconC1688_201310209 from '../assets/pallet-warehouse-mock/tertiary/cate-201310209.png'
import iconC1688_201357622 from '../assets/pallet-warehouse-mock/tertiary/cate-201357622.png'
import iconC1688_201965504 from '../assets/pallet-warehouse-mock/tertiary/cate-201965504.png'
import iconC1688_201973603 from '../assets/pallet-warehouse-mock/tertiary/cate-201973603.png'
import iconC1688_201306710 from '../assets/pallet-warehouse-mock/tertiary/cate-201306710.png'
import iconC1688_201973703 from '../assets/pallet-warehouse-mock/tertiary/cate-201973703.png'
import iconC1688_201301110 from '../assets/pallet-warehouse-mock/tertiary/cate-201301110.png'
import iconC1688_201971902 from '../assets/pallet-warehouse-mock/tertiary/cate-201971902.png'
import iconC1688_201971702 from '../assets/pallet-warehouse-mock/tertiary/cate-201971702.png'
import iconC1688_202047603 from '../assets/pallet-warehouse-mock/tertiary/cate-202047603.png'
import iconC1688_201971402 from '../assets/pallet-warehouse-mock/tertiary/cate-201971402.png'
import iconC1688_122320009 from '../assets/pallet-warehouse-mock/tertiary/cate-122320009.png'
import iconC1688_201308707 from '../assets/pallet-warehouse-mock/tertiary/cate-201308707.png'
import iconC1688_122362006 from '../assets/pallet-warehouse-mock/tertiary/cate-122362006.png'
import iconC1688_122402005 from '../assets/pallet-warehouse-mock/tertiary/cate-122402005.png'
import iconC1688_201162403 from '../assets/pallet-warehouse-mock/tertiary/cate-201162403.png'
import iconC1688_122636002 from '../assets/pallet-warehouse-mock/tertiary/cate-122636002.png'
import iconC1688_201156804 from '../assets/pallet-warehouse-mock/tertiary/cate-201156804.png'
import iconC1688_201354315 from '../assets/pallet-warehouse-mock/tertiary/cate-201354315.png'
import iconC1688_201162104 from '../assets/pallet-warehouse-mock/tertiary/cate-201162104.png'
import iconC1688_201304914 from '../assets/pallet-warehouse-mock/tertiary/cate-201304914.png'
import iconC1688_201309605 from '../assets/pallet-warehouse-mock/tertiary/cate-201309605.png'
import iconC1688_201955005 from '../assets/pallet-warehouse-mock/tertiary/cate-201955005.png'
import iconC1688_201972105 from '../assets/pallet-warehouse-mock/tertiary/cate-201972105.png'
import iconC1688_201955607 from '../assets/pallet-warehouse-mock/tertiary/cate-201955607.png'
import iconC1688_202042102 from '../assets/pallet-warehouse-mock/tertiary/cate-202042102.png'
import iconC1688_202049303 from '../assets/pallet-warehouse-mock/tertiary/cate-202049303.png'
import iconC1688_201302411 from '../assets/pallet-warehouse-mock/tertiary/cate-201302411.png'
import iconC1688_122396006 from '../assets/pallet-warehouse-mock/tertiary/cate-122396006.png'
import iconC1688_1043774 from '../assets/pallet-warehouse-mock/tertiary/cate-1043774.png'
import iconC1688_122406005 from '../assets/pallet-warehouse-mock/tertiary/cate-122406005.png'
import iconC1688_122386003 from '../assets/pallet-warehouse-mock/tertiary/cate-122386003.png'
import iconC1688_122162001 from '../assets/pallet-warehouse-mock/tertiary/cate-122162001.png'
import iconC1688_122364004 from '../assets/pallet-warehouse-mock/tertiary/cate-122364004.png'
import iconC1688_122166001 from '../assets/pallet-warehouse-mock/tertiary/cate-122166001.png'
import iconC1688_122404004 from '../assets/pallet-warehouse-mock/tertiary/cate-122404004.png'
import iconC1688_122346005 from '../assets/pallet-warehouse-mock/tertiary/cate-122346005.png'
import iconC1688_201351814 from '../assets/pallet-warehouse-mock/tertiary/cate-201351814.png'
import iconC1688_201349519 from '../assets/pallet-warehouse-mock/tertiary/cate-201349519.png'
import iconC1688_201830114 from '../assets/pallet-warehouse-mock/tertiary/cate-201830114.png'
import iconC1688_201998301 from '../assets/pallet-warehouse-mock/tertiary/cate-201998301.png'
import iconC1688_201657303 from '../assets/pallet-warehouse-mock/tertiary/cate-201657303.png'
import iconC1688_201357118 from '../assets/pallet-warehouse-mock/tertiary/cate-201357118.png'
import iconC1688_201356913 from '../assets/pallet-warehouse-mock/tertiary/cate-201356913.png'
import iconC1688_201658403 from '../assets/pallet-warehouse-mock/tertiary/cate-201658403.png'
import iconC1688_201965107 from '../assets/pallet-warehouse-mock/tertiary/cate-201965107.png'
import iconC1688_201955404 from '../assets/pallet-warehouse-mock/tertiary/cate-201955404.png'
import iconC1688_201355314 from '../assets/pallet-warehouse-mock/tertiary/cate-201355314.png'
import iconC1688_122620005 from '../assets/pallet-warehouse-mock/tertiary/cate-122620005.png'
import iconC1688_125744004 from '../assets/pallet-warehouse-mock/tertiary/cate-125744004.png'
import iconC1688_127758005 from '../assets/pallet-warehouse-mock/tertiary/cate-127758005.png'
import iconC1688_1032721 from '../assets/pallet-warehouse-mock/tertiary/cate-1032721.png'
import iconC1688_122322007 from '../assets/pallet-warehouse-mock/tertiary/cate-122322007.png'
import iconC1688_201161002 from '../assets/pallet-warehouse-mock/tertiary/cate-201161002.png'
import iconC1688_201161204 from '../assets/pallet-warehouse-mock/tertiary/cate-201161204.png'
import iconC1688_201159508 from '../assets/pallet-warehouse-mock/tertiary/cate-201159508.png'
import iconC1688_201304006 from '../assets/pallet-warehouse-mock/tertiary/cate-201304006.png'
import iconC1688_201156806 from '../assets/pallet-warehouse-mock/tertiary/cate-201156806.png'
import iconC1688_201157505 from '../assets/pallet-warehouse-mock/tertiary/cate-201157505.png'
import iconC1688_201222102 from '../assets/pallet-warehouse-mock/tertiary/cate-201222102.png'
import iconC1688_201163203 from '../assets/pallet-warehouse-mock/tertiary/cate-201163203.png'
import iconC1688_201163404 from '../assets/pallet-warehouse-mock/tertiary/cate-201163404.png'
import iconC1688_201161205 from '../assets/pallet-warehouse-mock/tertiary/cate-201161205.png'
import iconC1688_125740006 from '../assets/pallet-warehouse-mock/tertiary/cate-125740006.png'
import iconC1688_201996402 from '../assets/pallet-warehouse-mock/tertiary/cate-201996402.png'
import iconC1688_201813603 from '../assets/pallet-warehouse-mock/tertiary/cate-201813603.png'
import iconC1688_201155704 from '../assets/pallet-warehouse-mock/tertiary/cate-201155704.png'
import iconC1688_201160307 from '../assets/pallet-warehouse-mock/tertiary/cate-201160307.png'
import iconC1688_201975905 from '../assets/pallet-warehouse-mock/tertiary/cate-201975905.png'
import iconC1688_202045703 from '../assets/pallet-warehouse-mock/tertiary/cate-202045703.png'
import iconC1688_201161708 from '../assets/pallet-warehouse-mock/tertiary/cate-201161708.png'
import iconC1688_201310206 from '../assets/pallet-warehouse-mock/tertiary/cate-201310206.png'
import iconC1688_202050102 from '../assets/pallet-warehouse-mock/tertiary/cate-202050102.png'
import iconC1688_1033567 from '../assets/pallet-warehouse-mock/tertiary/cate-1033567.png'
import iconC1688_1033565 from '../assets/pallet-warehouse-mock/tertiary/cate-1033565.png'
import iconC1688_125750005 from '../assets/pallet-warehouse-mock/tertiary/cate-125750005.png'
import iconC1688_125086003 from '../assets/pallet-warehouse-mock/tertiary/cate-125086003.png'
import iconC1688_1036809 from '../assets/pallet-warehouse-mock/tertiary/cate-1036809.png'
import iconC1688_1044653 from '../assets/pallet-warehouse-mock/tertiary/cate-1044653.png'
import iconC1688_1033564 from '../assets/pallet-warehouse-mock/tertiary/cate-1033564.png'
import iconC1688_201304310 from '../assets/pallet-warehouse-mock/tertiary/cate-201304310.png'
import iconC1688_201598504 from '../assets/pallet-warehouse-mock/tertiary/cate-201598504.png'
import iconC1688_1033563 from '../assets/pallet-warehouse-mock/tertiary/cate-1033563.png'
import iconC1688_201572922 from '../assets/pallet-warehouse-mock/tertiary/cate-201572922.png'
import iconC1688_1044994 from '../assets/pallet-warehouse-mock/tertiary/cate-1044994.png'
import iconC1688_201967807 from '../assets/pallet-warehouse-mock/tertiary/cate-201967807.png'
import iconC1688_201835301 from '../assets/pallet-warehouse-mock/tertiary/cate-201835301.png'
import iconC1688_201859303 from '../assets/pallet-warehouse-mock/tertiary/cate-201859303.png'
import iconC1688_202041202 from '../assets/pallet-warehouse-mock/tertiary/cate-202041202.png'
import iconC1688_202043502 from '../assets/pallet-warehouse-mock/tertiary/cate-202043502.png'
import iconC1688_201835401 from '../assets/pallet-warehouse-mock/tertiary/cate-201835401.png'
import iconC1688_202043304 from '../assets/pallet-warehouse-mock/tertiary/cate-202043304.png'
import iconC1688_202045503 from '../assets/pallet-warehouse-mock/tertiary/cate-202045503.png'
import iconC1688_201977004 from '../assets/pallet-warehouse-mock/tertiary/cate-201977004.png'
import iconC1688_202044503 from '../assets/pallet-warehouse-mock/tertiary/cate-202044503.png'
import iconC1688_202048502 from '../assets/pallet-warehouse-mock/tertiary/cate-202048502.png'
import iconC1688_201823203 from '../assets/pallet-warehouse-mock/tertiary/cate-201823203.png'
import iconC1688_1043982 from '../assets/pallet-warehouse-mock/tertiary/cate-1043982.png'
import iconC1688_1036894 from '../assets/pallet-warehouse-mock/tertiary/cate-1036894.png'
import iconC1688_1036896 from '../assets/pallet-warehouse-mock/tertiary/cate-1036896.png'
import iconC1688_121490001 from '../assets/pallet-warehouse-mock/tertiary/cate-121490001.png'
import iconC1688_1037347 from '../assets/pallet-warehouse-mock/tertiary/cate-1037347.png'
import iconC1688_1036898 from '../assets/pallet-warehouse-mock/tertiary/cate-1036898.png'
import iconC1688_1552 from '../assets/pallet-warehouse-mock/tertiary/cate-1552.png'
import iconC1688_124194003 from '../assets/pallet-warehouse-mock/tertiary/cate-124194003.png'
import iconC1688_1043984 from '../assets/pallet-warehouse-mock/tertiary/cate-1043984.png'
import iconC1688_1033571 from '../assets/pallet-warehouse-mock/tertiary/cate-1033571.png'
import iconC1688_122326006 from '../assets/pallet-warehouse-mock/tertiary/cate-122326006.png'
import iconC1688_122342007 from '../assets/pallet-warehouse-mock/tertiary/cate-122342007.png'
import iconC1688_124194004 from '../assets/pallet-warehouse-mock/tertiary/cate-124194004.png'
import iconC1688_201340514 from '../assets/pallet-warehouse-mock/tertiary/cate-201340514.png'
import iconC1688_201686602 from '../assets/pallet-warehouse-mock/tertiary/cate-201686602.png'
import iconC1688_124186005 from '../assets/pallet-warehouse-mock/tertiary/cate-124186005.png'
import iconC1688_121552002 from '../assets/pallet-warehouse-mock/tertiary/cate-121552002.png'
import iconC1688_201760101 from '../assets/pallet-warehouse-mock/tertiary/cate-201760101.png'
import iconC1688_122344003 from '../assets/pallet-warehouse-mock/tertiary/cate-122344003.png'
import iconC1688_201308711 from '../assets/pallet-warehouse-mock/tertiary/cate-201308711.png'
import iconC1688_121490005 from '../assets/pallet-warehouse-mock/tertiary/cate-121490005.png'
import iconC1688_201745202 from '../assets/pallet-warehouse-mock/tertiary/cate-201745202.png'
import iconC1688_201766501 from '../assets/pallet-warehouse-mock/tertiary/cate-201766501.png'
import iconC1688_122522002 from '../assets/pallet-warehouse-mock/tertiary/cate-122522002.png'
import iconC1688_122406006 from '../assets/pallet-warehouse-mock/tertiary/cate-122406006.png'
import iconC1688_121542003 from '../assets/pallet-warehouse-mock/tertiary/cate-121542003.png'
import iconC1688_121534005 from '../assets/pallet-warehouse-mock/tertiary/cate-121534005.png'
import iconC1688_1036892 from '../assets/pallet-warehouse-mock/tertiary/cate-1036892.png'
import iconC1688_201638360 from '../assets/pallet-warehouse-mock/tertiary/cate-201638360.png'
import iconC1688_201762103 from '../assets/pallet-warehouse-mock/tertiary/cate-201762103.png'
import iconC1688_121542002 from '../assets/pallet-warehouse-mock/tertiary/cate-121542002.png'
import iconC1688_201305809 from '../assets/pallet-warehouse-mock/tertiary/cate-201305809.png'
import iconC1688_122410001 from '../assets/pallet-warehouse-mock/tertiary/cate-122410001.png'
import iconC1688_122546002 from '../assets/pallet-warehouse-mock/tertiary/cate-122546002.png'
import iconC1688_122654001 from '../assets/pallet-warehouse-mock/tertiary/cate-122654001.png'
import iconC1688_201630960 from '../assets/pallet-warehouse-mock/tertiary/cate-201630960.png'
import iconC1688_201545015 from '../assets/pallet-warehouse-mock/tertiary/cate-201545015.png'
import iconC1688_122544001 from '../assets/pallet-warehouse-mock/tertiary/cate-122544001.png'
import iconC1688_201754401 from '../assets/pallet-warehouse-mock/tertiary/cate-201754401.png'
import iconC1688_202154940 from '../assets/pallet-warehouse-mock/tertiary/cate-202154940.png'
import iconC1688_201560909 from '../assets/pallet-warehouse-mock/tertiary/cate-201560909.png'
import iconC1688_201558111 from '../assets/pallet-warehouse-mock/tertiary/cate-201558111.png'
import iconC1688_124186006 from '../assets/pallet-warehouse-mock/tertiary/cate-124186006.png'
import iconC1688_1035635 from '../assets/pallet-warehouse-mock/tertiary/cate-1035635.png'
import iconC1688_1039274 from '../assets/pallet-warehouse-mock/tertiary/cate-1039274.png'
import iconC1688_121378001 from '../assets/pallet-warehouse-mock/tertiary/cate-121378001.png'
import iconC1688_1032749 from '../assets/pallet-warehouse-mock/tertiary/cate-1032749.png'
import iconC1688_121498001 from '../assets/pallet-warehouse-mock/tertiary/cate-121498001.png'
import iconC1688_1032750 from '../assets/pallet-warehouse-mock/tertiary/cate-1032750.png'
import iconC1688_1035992 from '../assets/pallet-warehouse-mock/tertiary/cate-1035992.png'
import iconC1688_1043974 from '../assets/pallet-warehouse-mock/tertiary/cate-1043974.png'
import iconC1688_1048275 from '../assets/pallet-warehouse-mock/tertiary/cate-1048275.png'
import iconC1688_1032751 from '../assets/pallet-warehouse-mock/tertiary/cate-1032751.png'
import iconC1688_1037307 from '../assets/pallet-warehouse-mock/tertiary/cate-1037307.png'
import iconC1688_1037306 from '../assets/pallet-warehouse-mock/tertiary/cate-1037306.png'
import iconC1688_1032739 from '../assets/pallet-warehouse-mock/tertiary/cate-1032739.png'
import iconC1688_201560113 from '../assets/pallet-warehouse-mock/tertiary/cate-201560113.png'
import iconC1688_1037309 from '../assets/pallet-warehouse-mock/tertiary/cate-1037309.png'
import iconC1688_122344007 from '../assets/pallet-warehouse-mock/tertiary/cate-122344007.png'
import iconC1688_1048038 from '../assets/pallet-warehouse-mock/tertiary/cate-1048038.png'
import iconC1688_201308705 from '../assets/pallet-warehouse-mock/tertiary/cate-201308705.png'
import iconC1688_201354814 from '../assets/pallet-warehouse-mock/tertiary/cate-201354814.png'
import iconC1688_201634547 from '../assets/pallet-warehouse-mock/tertiary/cate-201634547.png'
import iconC1688_124742031 from '../assets/pallet-warehouse-mock/tertiary/cate-124742031.png'
import iconC1688_122268006 from '../assets/pallet-warehouse-mock/tertiary/cate-122268006.png'
import iconC1688_122410003 from '../assets/pallet-warehouse-mock/tertiary/cate-122410003.png'
import iconC1688_201767402 from '../assets/pallet-warehouse-mock/tertiary/cate-201767402.png'
import iconC1688_124262002 from '../assets/pallet-warehouse-mock/tertiary/cate-124262002.png'
import iconC1688_201310314 from '../assets/pallet-warehouse-mock/tertiary/cate-201310314.png'
import iconC1688_201694403 from '../assets/pallet-warehouse-mock/tertiary/cate-201694403.png'
import iconC1688_122388005 from '../assets/pallet-warehouse-mock/tertiary/cate-122388005.png'
import iconC1688_1043955 from '../assets/pallet-warehouse-mock/tertiary/cate-1043955.png'
import iconC1688_201690503 from '../assets/pallet-warehouse-mock/tertiary/cate-201690503.png'
import iconC1688_201710401 from '../assets/pallet-warehouse-mock/tertiary/cate-201710401.png'
import iconC1688_201828601 from '../assets/pallet-warehouse-mock/tertiary/cate-201828601.png'
import iconC1688_201802001 from '../assets/pallet-warehouse-mock/tertiary/cate-201802001.png'
import iconC1688_201219909 from '../assets/pallet-warehouse-mock/tertiary/cate-201219909.png'
import iconC1688_201766401 from '../assets/pallet-warehouse-mock/tertiary/cate-201766401.png'
import iconC1688_201309306 from '../assets/pallet-warehouse-mock/tertiary/cate-201309306.png'
import iconC1688_201628049 from '../assets/pallet-warehouse-mock/tertiary/cate-201628049.png'
import iconC1688_122312007 from '../assets/pallet-warehouse-mock/tertiary/cate-122312007.png'
import iconC1688_1037029 from '../assets/pallet-warehouse-mock/tertiary/cate-1037029.png'
import iconC1688_122362005 from '../assets/pallet-warehouse-mock/tertiary/cate-122362005.png'
import iconC1688_122340005 from '../assets/pallet-warehouse-mock/tertiary/cate-122340005.png'
import iconC1688_122554002 from '../assets/pallet-warehouse-mock/tertiary/cate-122554002.png'
import iconC1688_124196002 from '../assets/pallet-warehouse-mock/tertiary/cate-124196002.png'
import iconC1688_122554001 from '../assets/pallet-warehouse-mock/tertiary/cate-122554001.png'
import iconC1688_124190020 from '../assets/pallet-warehouse-mock/tertiary/cate-124190020.png'
import iconC1688_122358003 from '../assets/pallet-warehouse-mock/tertiary/cate-122358003.png'
import iconC1688_122396007 from '../assets/pallet-warehouse-mock/tertiary/cate-122396007.png'
import iconC1688_122378005 from '../assets/pallet-warehouse-mock/tertiary/cate-122378005.png'
import iconC1688_122628002 from '../assets/pallet-warehouse-mock/tertiary/cate-122628002.png'
import iconC1688_1048040 from '../assets/pallet-warehouse-mock/tertiary/cate-1048040.png'
import iconC1688_122556001 from '../assets/pallet-warehouse-mock/tertiary/cate-122556001.png'
import iconC1688_1035625 from '../assets/pallet-warehouse-mock/tertiary/cate-1035625.png'
import iconC1688_1043154 from '../assets/pallet-warehouse-mock/tertiary/cate-1043154.png'
import iconC1688_122558001 from '../assets/pallet-warehouse-mock/tertiary/cate-122558001.png'
import iconC1688_122356005 from '../assets/pallet-warehouse-mock/tertiary/cate-122356005.png'
import iconC1688_1043157 from '../assets/pallet-warehouse-mock/tertiary/cate-1043157.png'
import iconC1688_10320 from '../assets/pallet-warehouse-mock/tertiary/cate-10320.png'
import iconC1688_1043952 from '../assets/pallet-warehouse-mock/tertiary/cate-1043952.png'
import iconC1688_124270013 from '../assets/pallet-warehouse-mock/tertiary/cate-124270013.png'
import iconC1688_1043953 from '../assets/pallet-warehouse-mock/tertiary/cate-1043953.png'
import iconC1688_122324008 from '../assets/pallet-warehouse-mock/tertiary/cate-122324008.png'
import iconC1688_1043954 from '../assets/pallet-warehouse-mock/tertiary/cate-1043954.png'
import iconC1688_123860003 from '../assets/pallet-warehouse-mock/tertiary/cate-123860003.png'
import iconC1688_123610001 from '../assets/pallet-warehouse-mock/tertiary/cate-123610001.png'
import iconC1688_124262003 from '../assets/pallet-warehouse-mock/tertiary/cate-124262003.png'
import iconC1688_122362008 from '../assets/pallet-warehouse-mock/tertiary/cate-122362008.png'
import iconC1688_122378006 from '../assets/pallet-warehouse-mock/tertiary/cate-122378006.png'
import iconC1688_1043153 from '../assets/pallet-warehouse-mock/tertiary/cate-1043153.png'
import iconC1688_122328009 from '../assets/pallet-warehouse-mock/tertiary/cate-122328009.png'
import iconC1688_122982012 from '../assets/pallet-warehouse-mock/tertiary/cate-122982012.png'
import iconC1688_1044043 from '../assets/pallet-warehouse-mock/tertiary/cate-1044043.png'
import iconC1688_1048039 from '../assets/pallet-warehouse-mock/tertiary/cate-1048039.png'
import iconC1688_122638002 from '../assets/pallet-warehouse-mock/tertiary/cate-122638002.png'
import iconC1688_123862002 from '../assets/pallet-warehouse-mock/tertiary/cate-123862002.png'
import iconC1688_201308607 from '../assets/pallet-warehouse-mock/tertiary/cate-201308607.png'
import iconC1688_122344009 from '../assets/pallet-warehouse-mock/tertiary/cate-122344009.png'
import iconC1688_122638003 from '../assets/pallet-warehouse-mock/tertiary/cate-122638003.png'
import iconC1688_123864002 from '../assets/pallet-warehouse-mock/tertiary/cate-123864002.png'
import iconC1688_122406008 from '../assets/pallet-warehouse-mock/tertiary/cate-122406008.png'
import iconC1688_201303612 from '../assets/pallet-warehouse-mock/tertiary/cate-201303612.png'
import iconC1688_126594003 from '../assets/pallet-warehouse-mock/tertiary/cate-126594003.png'
import iconC1688_201304707 from '../assets/pallet-warehouse-mock/tertiary/cate-201304707.png'
import iconC1688_122616002 from '../assets/pallet-warehouse-mock/tertiary/cate-122616002.png'
import iconC1688_202156825 from '../assets/pallet-warehouse-mock/tertiary/cate-202156825.png'
import iconC1688_1043775 from '../assets/pallet-warehouse-mock/tertiary/cate-1043775.png'
import iconC1688_122650001 from '../assets/pallet-warehouse-mock/tertiary/cate-122650001.png'
import iconC1688_1043776 from '../assets/pallet-warehouse-mock/tertiary/cate-1043776.png'
import iconC1688_122308008 from '../assets/pallet-warehouse-mock/tertiary/cate-122308008.png'
import iconC1688_1046729 from '../assets/pallet-warehouse-mock/tertiary/cate-1046729.png'
import iconC1688_201160404 from '../assets/pallet-warehouse-mock/tertiary/cate-201160404.png'
import iconC1688_122362007 from '../assets/pallet-warehouse-mock/tertiary/cate-122362007.png'
import iconC1688_201160704 from '../assets/pallet-warehouse-mock/tertiary/cate-201160704.png'
import iconC1688_122166002 from '../assets/pallet-warehouse-mock/tertiary/cate-122166002.png'
import iconC1688_122168001 from '../assets/pallet-warehouse-mock/tertiary/cate-122168001.png'
import iconC1688_122306010 from '../assets/pallet-warehouse-mock/tertiary/cate-122306010.png'
import iconC1688_10301 from '../assets/pallet-warehouse-mock/tertiary/cate-10301.png'
import iconC1688_122354013 from '../assets/pallet-warehouse-mock/tertiary/cate-122354013.png'
import iconC1688_122574001 from '../assets/pallet-warehouse-mock/tertiary/cate-122574001.png'
import iconC1688_1032647 from '../assets/pallet-warehouse-mock/tertiary/cate-1032647.png'
import iconC1688_126572004 from '../assets/pallet-warehouse-mock/tertiary/cate-126572004.png'
import iconC1688_201752702 from '../assets/pallet-warehouse-mock/tertiary/cate-201752702.png'
import iconC1688_202052502 from '../assets/pallet-warehouse-mock/tertiary/cate-202052502.png'
import iconC1688_201340215 from '../assets/pallet-warehouse-mock/tertiary/cate-201340215.png'
import iconC1688_122328010 from '../assets/pallet-warehouse-mock/tertiary/cate-122328010.png'
import iconC1688_122328006 from '../assets/pallet-warehouse-mock/tertiary/cate-122328006.png'
import iconC1688_122406002 from '../assets/pallet-warehouse-mock/tertiary/cate-122406002.png'
import iconC1688_122350004 from '../assets/pallet-warehouse-mock/tertiary/cate-122350004.png'
import iconC1688_122382010 from '../assets/pallet-warehouse-mock/tertiary/cate-122382010.png'
import iconC1688_1043966 from '../assets/pallet-warehouse-mock/tertiary/cate-1043966.png'
import iconC1688_122344004 from '../assets/pallet-warehouse-mock/tertiary/cate-122344004.png'
import iconC1688_122404003 from '../assets/pallet-warehouse-mock/tertiary/cate-122404003.png'
import iconC1688_201338613 from '../assets/pallet-warehouse-mock/tertiary/cate-201338613.png'
import iconC1688_1551 from '../assets/pallet-warehouse-mock/tertiary/cate-1551.png'
import iconC1688_1040248 from '../assets/pallet-warehouse-mock/tertiary/cate-1040248.png'
import iconC1688_1037326 from '../assets/pallet-warehouse-mock/tertiary/cate-1037326.png'
import iconC1688_122552001 from '../assets/pallet-warehouse-mock/tertiary/cate-122552001.png'
import iconC1688_122382007 from '../assets/pallet-warehouse-mock/tertiary/cate-122382007.png'
import iconC1688_1037308 from '../assets/pallet-warehouse-mock/tertiary/cate-1037308.png'
import iconC1688_201344806 from '../assets/pallet-warehouse-mock/tertiary/cate-201344806.png'
import iconC1688_122570002 from '../assets/pallet-warehouse-mock/tertiary/cate-122570002.png'
import iconC1688_122540002 from '../assets/pallet-warehouse-mock/tertiary/cate-122540002.png'
import iconC1688_122938001 from '../assets/pallet-warehouse-mock/tertiary/cate-122938001.png'
import iconC1688_201303605 from '../assets/pallet-warehouse-mock/tertiary/cate-201303605.png'
import iconC1688_122582001 from '../assets/pallet-warehouse-mock/tertiary/cate-122582001.png'
import iconC1688_201897201 from '../assets/pallet-warehouse-mock/tertiary/cate-201897201.png'
import iconC1688_122572001 from '../assets/pallet-warehouse-mock/tertiary/cate-122572001.png'
import iconC1688_123612018 from '../assets/pallet-warehouse-mock/tertiary/cate-123612018.png'
import iconC1688_122576001 from '../assets/pallet-warehouse-mock/tertiary/cate-122576001.png'
import iconC1688_122578001 from '../assets/pallet-warehouse-mock/tertiary/cate-122578001.png'
import iconC1688_122558003 from '../assets/pallet-warehouse-mock/tertiary/cate-122558003.png'
import iconC1688_121488005 from '../assets/pallet-warehouse-mock/tertiary/cate-121488005.png'
import iconC1688_201359753 from '../assets/pallet-warehouse-mock/tertiary/cate-201359753.png'
import iconC1688_122538003 from '../assets/pallet-warehouse-mock/tertiary/cate-122538003.png'
import iconC1688_122580001 from '../assets/pallet-warehouse-mock/tertiary/cate-122580001.png'
import iconC1688_122550002 from '../assets/pallet-warehouse-mock/tertiary/cate-122550002.png'
import iconC1688_122522003 from '../assets/pallet-warehouse-mock/tertiary/cate-122522003.png'
import iconC1688_122516003 from '../assets/pallet-warehouse-mock/tertiary/cate-122516003.png'
import iconC1688_122540003 from '../assets/pallet-warehouse-mock/tertiary/cate-122540003.png'
import iconC1688_122936003 from '../assets/pallet-warehouse-mock/tertiary/cate-122936003.png'
import iconC1688_1043668 from '../assets/pallet-warehouse-mock/tertiary/cate-1043668.png'
import iconC1688_122570003 from '../assets/pallet-warehouse-mock/tertiary/cate-122570003.png'
import iconC1688_122570004 from '../assets/pallet-warehouse-mock/tertiary/cate-122570004.png'
import iconC1688_122548004 from '../assets/pallet-warehouse-mock/tertiary/cate-122548004.png'
import iconC1688_124272013 from '../assets/pallet-warehouse-mock/tertiary/cate-124272013.png'
import iconC1688_1045585 from '../assets/pallet-warehouse-mock/tertiary/cate-1045585.png'
import iconC1688_1045586 from '../assets/pallet-warehouse-mock/tertiary/cate-1045586.png'
import iconC1688_123608023 from '../assets/pallet-warehouse-mock/tertiary/cate-123608023.png'
import iconC1688_122936002 from '../assets/pallet-warehouse-mock/tertiary/cate-122936002.png'
import iconC1688_1045582 from '../assets/pallet-warehouse-mock/tertiary/cate-1045582.png'
import iconC1688_121494016 from '../assets/pallet-warehouse-mock/tertiary/cate-121494016.png'
import iconC1688_201306205 from '../assets/pallet-warehouse-mock/tertiary/cate-201306205.png'
import iconC1688_122794007 from '../assets/pallet-warehouse-mock/tertiary/cate-122794007.png'
import iconC1688_121496010 from '../assets/pallet-warehouse-mock/tertiary/cate-121496010.png'
import iconC1688_201770702 from '../assets/pallet-warehouse-mock/tertiary/cate-201770702.png'
import iconC1688_1045580 from '../assets/pallet-warehouse-mock/tertiary/cate-1045580.png'
import iconC1688_121488007 from '../assets/pallet-warehouse-mock/tertiary/cate-121488007.png'
import iconC1688_201306504 from '../assets/pallet-warehouse-mock/tertiary/cate-201306504.png'
import iconC1688_201469307 from '../assets/pallet-warehouse-mock/tertiary/cate-201469307.png'
import iconC1688_1045581 from '../assets/pallet-warehouse-mock/tertiary/cate-1045581.png'
import iconC1688_201306207 from '../assets/pallet-warehouse-mock/tertiary/cate-201306207.png'
import iconC1688_1045583 from '../assets/pallet-warehouse-mock/tertiary/cate-1045583.png'
import iconC1688_201301905 from '../assets/pallet-warehouse-mock/tertiary/cate-201301905.png'
import iconC1688_1046398 from '../assets/pallet-warehouse-mock/tertiary/cate-1046398.png'
import iconC1688_201309602 from '../assets/pallet-warehouse-mock/tertiary/cate-201309602.png'
import iconC1688_201355814 from '../assets/pallet-warehouse-mock/tertiary/cate-201355814.png'
import iconC1688_122936004 from '../assets/pallet-warehouse-mock/tertiary/cate-122936004.png'
import iconC1688_201355312 from '../assets/pallet-warehouse-mock/tertiary/cate-201355312.png'
import iconC1688_201353218 from '../assets/pallet-warehouse-mock/tertiary/cate-201353218.png'
import iconC1688_201348916 from '../assets/pallet-warehouse-mock/tertiary/cate-201348916.png'
import iconC1688_122816001 from '../assets/pallet-warehouse-mock/tertiary/cate-122816001.png'
import iconC1688_201623802 from '../assets/pallet-warehouse-mock/tertiary/cate-201623802.png'
import iconC1688_122796005 from '../assets/pallet-warehouse-mock/tertiary/cate-122796005.png'
import iconC1688_1045584 from '../assets/pallet-warehouse-mock/tertiary/cate-1045584.png'
import iconC1688_201357516 from '../assets/pallet-warehouse-mock/tertiary/cate-201357516.png'
import iconC1688_122932002 from '../assets/pallet-warehouse-mock/tertiary/cate-122932002.png'
import iconC1688_201357911 from '../assets/pallet-warehouse-mock/tertiary/cate-201357911.png'
import iconC1688_201355717 from '../assets/pallet-warehouse-mock/tertiary/cate-201355717.png'
import iconC1688_202146739 from '../assets/pallet-warehouse-mock/tertiary/cate-202146739.png'
import iconC1688_201355507 from '../assets/pallet-warehouse-mock/tertiary/cate-201355507.png'
import iconC1688_201355116 from '../assets/pallet-warehouse-mock/tertiary/cate-201355116.png'
import iconC1688_202062716 from '../assets/pallet-warehouse-mock/tertiary/cate-202062716.png'
import iconC1688_201352114 from '../assets/pallet-warehouse-mock/tertiary/cate-201352114.png'
import iconC1688_201351509 from '../assets/pallet-warehouse-mock/tertiary/cate-201351509.png'
import iconC1688_201348917 from '../assets/pallet-warehouse-mock/tertiary/cate-201348917.png'
import iconC1688_201350112 from '../assets/pallet-warehouse-mock/tertiary/cate-201350112.png'
import iconC1688_201348823 from '../assets/pallet-warehouse-mock/tertiary/cate-201348823.png'
import iconC1688_202156225 from '../assets/pallet-warehouse-mock/tertiary/cate-202156225.png'
import iconC1688_201352214 from '../assets/pallet-warehouse-mock/tertiary/cate-201352214.png'
import iconC1688_1035354 from '../assets/pallet-warehouse-mock/tertiary/cate-1035354.png'
import iconC1688_1032400 from '../assets/pallet-warehouse-mock/tertiary/cate-1032400.png'
import iconC1688_201162706 from '../assets/pallet-warehouse-mock/tertiary/cate-201162706.png'
import iconC1688_201155911 from '../assets/pallet-warehouse-mock/tertiary/cate-201155911.png'
import iconC1688_201157507 from '../assets/pallet-warehouse-mock/tertiary/cate-201157507.png'
import iconC1688_1035361 from '../assets/pallet-warehouse-mock/tertiary/cate-1035361.png'
import iconC1688_201160709 from '../assets/pallet-warehouse-mock/tertiary/cate-201160709.png'
import iconC1688_1035363 from '../assets/pallet-warehouse-mock/tertiary/cate-1035363.png'
import iconC1688_1035364 from '../assets/pallet-warehouse-mock/tertiary/cate-1035364.png'
import iconC1688_1035365 from '../assets/pallet-warehouse-mock/tertiary/cate-1035365.png'
import iconC1688_1035366 from '../assets/pallet-warehouse-mock/tertiary/cate-1035366.png'
import iconC1688_201157013 from '../assets/pallet-warehouse-mock/tertiary/cate-201157013.png'
import iconC1688_1035356 from '../assets/pallet-warehouse-mock/tertiary/cate-1035356.png'
import iconC1688_1035359 from '../assets/pallet-warehouse-mock/tertiary/cate-1035359.png'
import iconC1688_201302019 from '../assets/pallet-warehouse-mock/tertiary/cate-201302019.png'
import iconC1688_1035360 from '../assets/pallet-warehouse-mock/tertiary/cate-1035360.png'
import iconC1688_1035362 from '../assets/pallet-warehouse-mock/tertiary/cate-1035362.png'
import iconC1688_1035357 from '../assets/pallet-warehouse-mock/tertiary/cate-1035357.png'
import iconC1688_1035358 from '../assets/pallet-warehouse-mock/tertiary/cate-1035358.png'
import iconC1688_122320010 from '../assets/pallet-warehouse-mock/tertiary/cate-122320010.png'
import iconC1688_1035355 from '../assets/pallet-warehouse-mock/tertiary/cate-1035355.png'
import iconC1688_1036016 from '../assets/pallet-warehouse-mock/tertiary/cate-1036016.png'
import iconC1688_127116002 from '../assets/pallet-warehouse-mock/tertiary/cate-127116002.png'
import iconC1688_10309 from '../assets/pallet-warehouse-mock/tertiary/cate-10309.png'
import iconC1688_127126002 from '../assets/pallet-warehouse-mock/tertiary/cate-127126002.png'
import iconC1688_127102002 from '../assets/pallet-warehouse-mock/tertiary/cate-127102002.png'
import iconC1688_1043664 from '../assets/pallet-warehouse-mock/tertiary/cate-1043664.png'
import iconC1688_123608017 from '../assets/pallet-warehouse-mock/tertiary/cate-123608017.png'
import iconC1688_201160906 from '../assets/pallet-warehouse-mock/tertiary/cate-201160906.png'
import iconC1688_201337003 from '../assets/pallet-warehouse-mock/tertiary/cate-201337003.png'
import iconC1688_201357248 from '../assets/pallet-warehouse-mock/tertiary/cate-201357248.png'
import iconC1688_123608019 from '../assets/pallet-warehouse-mock/tertiary/cate-123608019.png'
import iconC1688_201156106 from '../assets/pallet-warehouse-mock/tertiary/cate-201156106.png'
import iconC1688_201357048 from '../assets/pallet-warehouse-mock/tertiary/cate-201357048.png'
import iconC1688_201155907 from '../assets/pallet-warehouse-mock/tertiary/cate-201155907.png'
import iconC1688_1043669 from '../assets/pallet-warehouse-mock/tertiary/cate-1043669.png'
import iconC1688_123618015 from '../assets/pallet-warehouse-mock/tertiary/cate-123618015.png'
import iconC1688_201163105 from '../assets/pallet-warehouse-mock/tertiary/cate-201163105.png'
import iconC1688_201302803 from '../assets/pallet-warehouse-mock/tertiary/cate-201302803.png'
import iconC1688_1043665 from '../assets/pallet-warehouse-mock/tertiary/cate-1043665.png'
import iconC1688_121492007 from '../assets/pallet-warehouse-mock/tertiary/cate-121492007.png'
import iconC1688_123622019 from '../assets/pallet-warehouse-mock/tertiary/cate-123622019.png'
import iconC1688_1043663 from '../assets/pallet-warehouse-mock/tertiary/cate-1043663.png'
import iconC1688_201358751 from '../assets/pallet-warehouse-mock/tertiary/cate-201358751.png'
import iconC1688_201356649 from '../assets/pallet-warehouse-mock/tertiary/cate-201356649.png'
import iconC1688_123618016 from '../assets/pallet-warehouse-mock/tertiary/cate-123618016.png'
import iconC1688_123620019 from '../assets/pallet-warehouse-mock/tertiary/cate-123620019.png'
import iconC1688_201350241 from '../assets/pallet-warehouse-mock/tertiary/cate-201350241.png'
import iconC1688_123618017 from '../assets/pallet-warehouse-mock/tertiary/cate-123618017.png'
import iconC1688_123612019 from '../assets/pallet-warehouse-mock/tertiary/cate-123612019.png'
import iconC1688_201304909 from '../assets/pallet-warehouse-mock/tertiary/cate-201304909.png'
import iconC1688_123620020 from '../assets/pallet-warehouse-mock/tertiary/cate-123620020.png'
import iconC1688_201360150 from '../assets/pallet-warehouse-mock/tertiary/cate-201360150.png'
import iconC1688_123620018 from '../assets/pallet-warehouse-mock/tertiary/cate-123620018.png'
import iconC1688_201354345 from '../assets/pallet-warehouse-mock/tertiary/cate-201354345.png'
import iconC1688_201358840 from '../assets/pallet-warehouse-mock/tertiary/cate-201358840.png'
import iconC1688_123612020 from '../assets/pallet-warehouse-mock/tertiary/cate-123612020.png'
import iconC1688_201350367 from '../assets/pallet-warehouse-mock/tertiary/cate-201350367.png'
import iconC1688_1043667 from '../assets/pallet-warehouse-mock/tertiary/cate-1043667.png'
import iconC1688_201306208 from '../assets/pallet-warehouse-mock/tertiary/cate-201306208.png'
import iconC1688_201686202 from '../assets/pallet-warehouse-mock/tertiary/cate-201686202.png'
import iconC1688_123616024 from '../assets/pallet-warehouse-mock/tertiary/cate-123616024.png'
import iconC1688_123608018 from '../assets/pallet-warehouse-mock/tertiary/cate-123608018.png'
import iconC1688_201355441 from '../assets/pallet-warehouse-mock/tertiary/cate-201355441.png'
import iconC1688_201356348 from '../assets/pallet-warehouse-mock/tertiary/cate-201356348.png'
import iconC1688_124742008 from '../assets/pallet-warehouse-mock/tertiary/cate-124742008.png'
import iconC1688_1032413 from '../assets/pallet-warehouse-mock/tertiary/cate-1032413.png'
import iconC1688_1032414 from '../assets/pallet-warehouse-mock/tertiary/cate-1032414.png'
import iconC1688_1035375 from '../assets/pallet-warehouse-mock/tertiary/cate-1035375.png'
import iconC1688_1035370 from '../assets/pallet-warehouse-mock/tertiary/cate-1035370.png'
import iconC1688_1307 from '../assets/pallet-warehouse-mock/tertiary/cate-1307.png'
import iconC1688_124734015 from '../assets/pallet-warehouse-mock/tertiary/cate-124734015.png'
import iconC1688_1035367 from '../assets/pallet-warehouse-mock/tertiary/cate-1035367.png'
import iconC1688_1035374 from '../assets/pallet-warehouse-mock/tertiary/cate-1035374.png'
import iconC1688_1035368 from '../assets/pallet-warehouse-mock/tertiary/cate-1035368.png'
import iconC1688_10354 from '../assets/pallet-warehouse-mock/tertiary/cate-10354.png'
import iconC1688_1035373 from '../assets/pallet-warehouse-mock/tertiary/cate-1035373.png'
import iconC1688_124734013 from '../assets/pallet-warehouse-mock/tertiary/cate-124734013.png'
import iconC1688_1035372 from '../assets/pallet-warehouse-mock/tertiary/cate-1035372.png'
import iconC1688_1035371 from '../assets/pallet-warehouse-mock/tertiary/cate-1035371.png'
import iconC1688_124736015 from '../assets/pallet-warehouse-mock/tertiary/cate-124736015.png'
import iconC1688_124734014 from '../assets/pallet-warehouse-mock/tertiary/cate-124734014.png'
import iconC1688_1033168 from '../assets/pallet-warehouse-mock/tertiary/cate-1033168.png'
import iconC1688_1032180 from '../assets/pallet-warehouse-mock/tertiary/cate-1032180.png'
import iconC1688_1033165 from '../assets/pallet-warehouse-mock/tertiary/cate-1033165.png'
import iconC1688_1033166 from '../assets/pallet-warehouse-mock/tertiary/cate-1033166.png'
import iconC1688_1033164 from '../assets/pallet-warehouse-mock/tertiary/cate-1033164.png'
import iconC1688_1032177 from '../assets/pallet-warehouse-mock/tertiary/cate-1032177.png'
import iconC1688_1033161 from '../assets/pallet-warehouse-mock/tertiary/cate-1033161.png'
import iconC1688_1032181 from '../assets/pallet-warehouse-mock/tertiary/cate-1032181.png'
import iconC1688_1033167 from '../assets/pallet-warehouse-mock/tertiary/cate-1033167.png'
import iconC1688_1032178 from '../assets/pallet-warehouse-mock/tertiary/cate-1032178.png'
import iconC1688_1032179 from '../assets/pallet-warehouse-mock/tertiary/cate-1032179.png'
import iconC1688_1033163 from '../assets/pallet-warehouse-mock/tertiary/cate-1033163.png'
import iconC1688_1033162 from '../assets/pallet-warehouse-mock/tertiary/cate-1033162.png'
import iconC1688_1036845 from '../assets/pallet-warehouse-mock/tertiary/cate-1036845.png'
import iconC1688_122932001 from '../assets/pallet-warehouse-mock/tertiary/cate-122932001.png'
import iconC1688_122942001 from '../assets/pallet-warehouse-mock/tertiary/cate-122942001.png'
import iconC1688_124960001 from '../assets/pallet-warehouse-mock/tertiary/cate-124960001.png'
import iconC1688_1047945 from '../assets/pallet-warehouse-mock/tertiary/cate-1047945.png'
import iconC1688_122934002 from '../assets/pallet-warehouse-mock/tertiary/cate-122934002.png'
import iconC1688_122938002 from '../assets/pallet-warehouse-mock/tertiary/cate-122938002.png'
import iconC1688_201157707 from '../assets/pallet-warehouse-mock/tertiary/cate-201157707.png'
import iconC1688_122938004 from '../assets/pallet-warehouse-mock/tertiary/cate-122938004.png'
import iconC1688_121498002 from '../assets/pallet-warehouse-mock/tertiary/cate-121498002.png'
import iconC1688_127122003 from '../assets/pallet-warehouse-mock/tertiary/cate-127122003.png'
import iconC1688_127132001 from '../assets/pallet-warehouse-mock/tertiary/cate-127132001.png'
import iconC1688_201359953 from '../assets/pallet-warehouse-mock/tertiary/cate-201359953.png'
import iconC1688_122934001 from '../assets/pallet-warehouse-mock/tertiary/cate-122934001.png'
import iconC1688_201699702 from '../assets/pallet-warehouse-mock/tertiary/cate-201699702.png'
import iconC1688_122936001 from '../assets/pallet-warehouse-mock/tertiary/cate-122936001.png'
import iconC1688_201355847 from '../assets/pallet-warehouse-mock/tertiary/cate-201355847.png'
import iconC1688_1043662 from '../assets/pallet-warehouse-mock/tertiary/cate-1043662.png'
import iconC1688_201357047 from '../assets/pallet-warehouse-mock/tertiary/cate-201357047.png'
import iconC1688_1043666 from '../assets/pallet-warehouse-mock/tertiary/cate-1043666.png'
import iconC1688_201309905 from '../assets/pallet-warehouse-mock/tertiary/cate-201309905.png'
import iconC1688_201356347 from '../assets/pallet-warehouse-mock/tertiary/cate-201356347.png'
import iconC1688_202052913 from '../assets/pallet-warehouse-mock/tertiary/cate-202052913.png'
import iconC1688_201354946 from '../assets/pallet-warehouse-mock/tertiary/cate-201354946.png'
import iconC1688_201355941 from '../assets/pallet-warehouse-mock/tertiary/cate-201355941.png'
import iconC1688_201356055 from '../assets/pallet-warehouse-mock/tertiary/cate-201356055.png'
import iconC1688_202062719 from '../assets/pallet-warehouse-mock/tertiary/cate-202062719.png'
import iconC1688_201359954 from '../assets/pallet-warehouse-mock/tertiary/cate-201359954.png'
import iconC1688_122938003 from '../assets/pallet-warehouse-mock/tertiary/cate-122938003.png'
import iconC1688_121498005 from '../assets/pallet-warehouse-mock/tertiary/cate-121498005.png'
import iconC1688_201335610 from '../assets/pallet-warehouse-mock/tertiary/cate-201335610.png'
import iconC1688_201306004 from '../assets/pallet-warehouse-mock/tertiary/cate-201306004.png'
import iconC1688_201355848 from '../assets/pallet-warehouse-mock/tertiary/cate-201355848.png'
import iconC1688_1046401 from '../assets/pallet-warehouse-mock/tertiary/cate-1046401.png'
import iconC1688_1046402 from '../assets/pallet-warehouse-mock/tertiary/cate-1046402.png'
import iconC1688_122314009 from '../assets/pallet-warehouse-mock/tertiary/cate-122314009.png'
import iconC1688_122344008 from '../assets/pallet-warehouse-mock/tertiary/cate-122344008.png'
import iconC1688_201861302 from '../assets/pallet-warehouse-mock/tertiary/cate-201861302.png'
import iconC1688_122366006 from '../assets/pallet-warehouse-mock/tertiary/cate-122366006.png'
import iconC1688_122324009 from '../assets/pallet-warehouse-mock/tertiary/cate-122324009.png'
import iconC1688_122306012 from '../assets/pallet-warehouse-mock/tertiary/cate-122306012.png'
import iconC1688_122350007 from '../assets/pallet-warehouse-mock/tertiary/cate-122350007.png'
import iconC1688_122324011 from '../assets/pallet-warehouse-mock/tertiary/cate-122324011.png'
import iconC1688_122318007 from '../assets/pallet-warehouse-mock/tertiary/cate-122318007.png'
import iconC1688_201351665 from '../assets/pallet-warehouse-mock/tertiary/cate-201351665.png'
import iconC1688_122318006 from '../assets/pallet-warehouse-mock/tertiary/cate-122318006.png'
import iconC1688_122374011 from '../assets/pallet-warehouse-mock/tertiary/cate-122374011.png'
import iconC1688_122324010 from '../assets/pallet-warehouse-mock/tertiary/cate-122324010.png'
import iconC1688_122374012 from '../assets/pallet-warehouse-mock/tertiary/cate-122374012.png'
import iconC1688_122340006 from '../assets/pallet-warehouse-mock/tertiary/cate-122340006.png'
import iconC1688_122404005 from '../assets/pallet-warehouse-mock/tertiary/cate-122404005.png'
import iconC1688_201161208 from '../assets/pallet-warehouse-mock/tertiary/cate-201161208.png'
import iconC1688_122330012 from '../assets/pallet-warehouse-mock/tertiary/cate-122330012.png'
import iconC1688_122364007 from '../assets/pallet-warehouse-mock/tertiary/cate-122364007.png'
import iconC1688_122374010 from '../assets/pallet-warehouse-mock/tertiary/cate-122374010.png'
import iconC1688_122314008 from '../assets/pallet-warehouse-mock/tertiary/cate-122314008.png'
import iconC1688_1032648 from '../assets/pallet-warehouse-mock/tertiary/cate-1032648.png'
import iconC1688_122358005 from '../assets/pallet-warehouse-mock/tertiary/cate-122358005.png'
import iconC1688_122348008 from '../assets/pallet-warehouse-mock/tertiary/cate-122348008.png'
import iconC1688_122330011 from '../assets/pallet-warehouse-mock/tertiary/cate-122330011.png'
import iconC1688_122384005 from '../assets/pallet-warehouse-mock/tertiary/cate-122384005.png'
import iconC1688_1032644 from '../assets/pallet-warehouse-mock/tertiary/cate-1032644.png'
import iconC1688_202055714 from '../assets/pallet-warehouse-mock/tertiary/cate-202055714.png'
import iconC1688_201791901 from '../assets/pallet-warehouse-mock/tertiary/cate-201791901.png'
import iconC1688_122342008 from '../assets/pallet-warehouse-mock/tertiary/cate-122342008.png'
import iconC1688_202052214 from '../assets/pallet-warehouse-mock/tertiary/cate-202052214.png'
import iconC1688_121486003 from '../assets/pallet-warehouse-mock/tertiary/cate-121486003.png'
import iconC1688_123618018 from '../assets/pallet-warehouse-mock/tertiary/cate-123618018.png'
import iconC1688_123616025 from '../assets/pallet-warehouse-mock/tertiary/cate-123616025.png'
import iconC1688_123610021 from '../assets/pallet-warehouse-mock/tertiary/cate-123610021.png'
import iconC1688_123618019 from '../assets/pallet-warehouse-mock/tertiary/cate-123618019.png'
import iconC1688_1032649 from '../assets/pallet-warehouse-mock/tertiary/cate-1032649.png'
import iconC1688_123608020 from '../assets/pallet-warehouse-mock/tertiary/cate-123608020.png'
import iconC1688_123620021 from '../assets/pallet-warehouse-mock/tertiary/cate-123620021.png'
import iconC1688_201357368 from '../assets/pallet-warehouse-mock/tertiary/cate-201357368.png'
import iconC1688_201700101 from '../assets/pallet-warehouse-mock/tertiary/cate-201700101.png'
import iconC1688_201693704 from '../assets/pallet-warehouse-mock/tertiary/cate-201693704.png'
import iconC1688_201691602 from '../assets/pallet-warehouse-mock/tertiary/cate-201691602.png'
import iconC1688_201774701 from '../assets/pallet-warehouse-mock/tertiary/cate-201774701.png'
import iconC1688_201699801 from '../assets/pallet-warehouse-mock/tertiary/cate-201699801.png'
import iconC1688_201774601 from '../assets/pallet-warehouse-mock/tertiary/cate-201774601.png'
import iconC1688_201693302 from '../assets/pallet-warehouse-mock/tertiary/cate-201693302.png'
import iconC1688_201696002 from '../assets/pallet-warehouse-mock/tertiary/cate-201696002.png'
import iconC1688_201693703 from '../assets/pallet-warehouse-mock/tertiary/cate-201693703.png'
import iconC1688_201699901 from '../assets/pallet-warehouse-mock/tertiary/cate-201699901.png'
import iconC1688_122208004 from '../assets/pallet-warehouse-mock/tertiary/cate-122208004.png'
import iconC1688_122404001 from '../assets/pallet-warehouse-mock/tertiary/cate-122404001.png'
import iconC1688_122794003 from '../assets/pallet-warehouse-mock/tertiary/cate-122794003.png'
import iconC1688_121504007 from '../assets/pallet-warehouse-mock/tertiary/cate-121504007.png'
import iconC1688_122982004 from '../assets/pallet-warehouse-mock/tertiary/cate-122982004.png'
import iconC1688_122796001 from '../assets/pallet-warehouse-mock/tertiary/cate-122796001.png'
import iconC1688_122772003 from '../assets/pallet-warehouse-mock/tertiary/cate-122772003.png'
import iconC1688_123616026 from '../assets/pallet-warehouse-mock/tertiary/cate-123616026.png'
import iconC1688_122942002 from '../assets/pallet-warehouse-mock/tertiary/cate-122942002.png'
import iconC1688_201906401 from '../assets/pallet-warehouse-mock/tertiary/cate-201906401.png'
import iconC1688_1033129 from '../assets/pallet-warehouse-mock/tertiary/cate-1033129.png'
import iconC1688_122930002 from '../assets/pallet-warehouse-mock/tertiary/cate-122930002.png'
import iconC1688_122774002 from '../assets/pallet-warehouse-mock/tertiary/cate-122774002.png'
import iconC1688_122744003 from '../assets/pallet-warehouse-mock/tertiary/cate-122744003.png'
import iconC1688_122796002 from '../assets/pallet-warehouse-mock/tertiary/cate-122796002.png'
import iconC1688_122794002 from '../assets/pallet-warehouse-mock/tertiary/cate-122794002.png'
import iconC1688_122932003 from '../assets/pallet-warehouse-mock/tertiary/cate-122932003.png'
import iconC1688_122798001 from '../assets/pallet-warehouse-mock/tertiary/cate-122798001.png'
import iconC1688_122798002 from '../assets/pallet-warehouse-mock/tertiary/cate-122798002.png'
import iconC1688_202152730 from '../assets/pallet-warehouse-mock/tertiary/cate-202152730.png'
import iconC1688_122934003 from '../assets/pallet-warehouse-mock/tertiary/cate-122934003.png'
import iconC1688_1038416 from '../assets/pallet-warehouse-mock/tertiary/cate-1038416.png'
import iconC1688_1337 from '../assets/pallet-warehouse-mock/tertiary/cate-1337.png'
import iconC1688_1323 from '../assets/pallet-warehouse-mock/tertiary/cate-1323.png'
import iconC1688_1321 from '../assets/pallet-warehouse-mock/tertiary/cate-1321.png'
import iconC1688_124740039 from '../assets/pallet-warehouse-mock/tertiary/cate-124740039.png'
import iconC1688_122794006 from '../assets/pallet-warehouse-mock/tertiary/cate-122794006.png'
import iconC1688_1033757 from '../assets/pallet-warehouse-mock/tertiary/cate-1033757.png'
import iconC1688_1032691 from '../assets/pallet-warehouse-mock/tertiary/cate-1032691.png'
import iconC1688_122794005 from '../assets/pallet-warehouse-mock/tertiary/cate-122794005.png'
import iconC1688_122800002 from '../assets/pallet-warehouse-mock/tertiary/cate-122800002.png'
import iconC1688_122744004 from '../assets/pallet-warehouse-mock/tertiary/cate-122744004.png'
import iconC1688_122800001 from '../assets/pallet-warehouse-mock/tertiary/cate-122800001.png'
import iconC1688_121496008 from '../assets/pallet-warehouse-mock/tertiary/cate-121496008.png'
import iconC1688_124066002 from '../assets/pallet-warehouse-mock/tertiary/cate-124066002.png'
import iconC1688_122796004 from '../assets/pallet-warehouse-mock/tertiary/cate-122796004.png'
import iconC1688_122772004 from '../assets/pallet-warehouse-mock/tertiary/cate-122772004.png'
import iconC1688_201900002 from '../assets/pallet-warehouse-mock/tertiary/cate-201900002.png'
import iconC1688_121494015 from '../assets/pallet-warehouse-mock/tertiary/cate-121494015.png'
import iconC1688_122794004 from '../assets/pallet-warehouse-mock/tertiary/cate-122794004.png'
import iconC1688_124958001 from '../assets/pallet-warehouse-mock/tertiary/cate-124958001.png'
import iconC1688_1046262 from '../assets/pallet-warehouse-mock/tertiary/cate-1046262.png'
import iconC1688_124958002 from '../assets/pallet-warehouse-mock/tertiary/cate-124958002.png'
import iconC1688_1036632 from '../assets/pallet-warehouse-mock/tertiary/cate-1036632.png'
import iconC1688_124954002 from '../assets/pallet-warehouse-mock/tertiary/cate-124954002.png'
import iconC1688_201303405 from '../assets/pallet-warehouse-mock/tertiary/cate-201303405.png'
import iconC1688_124956002 from '../assets/pallet-warehouse-mock/tertiary/cate-124956002.png'
import iconC1688_1046218 from '../assets/pallet-warehouse-mock/tertiary/cate-1046218.png'
import iconC1688_1046302 from '../assets/pallet-warehouse-mock/tertiary/cate-1046302.png'
import iconC1688_1037207 from '../assets/pallet-warehouse-mock/tertiary/cate-1037207.png'
import iconC1688_1046211 from '../assets/pallet-warehouse-mock/tertiary/cate-1046211.png'
import iconC1688_1046226 from '../assets/pallet-warehouse-mock/tertiary/cate-1046226.png'
import iconC1688_1046214 from '../assets/pallet-warehouse-mock/tertiary/cate-1046214.png'
import iconC1688_1046219 from '../assets/pallet-warehouse-mock/tertiary/cate-1046219.png'
import iconC1688_1046304 from '../assets/pallet-warehouse-mock/tertiary/cate-1046304.png'
import iconC1688_1046203 from '../assets/pallet-warehouse-mock/tertiary/cate-1046203.png'
import iconC1688_1046319 from '../assets/pallet-warehouse-mock/tertiary/cate-1046319.png'
import iconC1688_1036639 from '../assets/pallet-warehouse-mock/tertiary/cate-1036639.png'
import iconC1688_1046306 from '../assets/pallet-warehouse-mock/tertiary/cate-1046306.png'
import iconC1688_125316002 from '../assets/pallet-warehouse-mock/tertiary/cate-125316002.png'
import iconC1688_1046303 from '../assets/pallet-warehouse-mock/tertiary/cate-1046303.png'
import iconC1688_1046216 from '../assets/pallet-warehouse-mock/tertiary/cate-1046216.png'
import iconC1688_1046305 from '../assets/pallet-warehouse-mock/tertiary/cate-1046305.png'
import iconC1688_201301108 from '../assets/pallet-warehouse-mock/tertiary/cate-201301108.png'
import iconC1688_201598107 from '../assets/pallet-warehouse-mock/tertiary/cate-201598107.png'
import iconC1688_201609504 from '../assets/pallet-warehouse-mock/tertiary/cate-201609504.png'
import iconC1688_201609704 from '../assets/pallet-warehouse-mock/tertiary/cate-201609704.png'
import iconC1688_10430 from '../assets/pallet-warehouse-mock/tertiary/cate-10430.png'
import iconC1688_1035605 from '../assets/pallet-warehouse-mock/tertiary/cate-1035605.png'
import iconC1688_10429 from '../assets/pallet-warehouse-mock/tertiary/cate-10429.png'
import iconC1688_1044093 from '../assets/pallet-warehouse-mock/tertiary/cate-1044093.png'
import iconC1688_1038127 from '../assets/pallet-warehouse-mock/tertiary/cate-1038127.png'
import iconC1688_201222211 from '../assets/pallet-warehouse-mock/tertiary/cate-201222211.png'
import iconC1688_1036635 from '../assets/pallet-warehouse-mock/tertiary/cate-1036635.png'
import iconC1688_10434 from '../assets/pallet-warehouse-mock/tertiary/cate-10434.png'
import iconC1688_1032594 from '../assets/pallet-warehouse-mock/tertiary/cate-1032594.png'
import iconC1688_10433 from '../assets/pallet-warehouse-mock/tertiary/cate-10433.png'
import iconC1688_1032606 from '../assets/pallet-warehouse-mock/tertiary/cate-1032606.png'
import iconC1688_1032609 from '../assets/pallet-warehouse-mock/tertiary/cate-1032609.png'
import iconC1688_1032611 from '../assets/pallet-warehouse-mock/tertiary/cate-1032611.png'
import iconC1688_1032608 from '../assets/pallet-warehouse-mock/tertiary/cate-1032608.png'
import iconC1688_1032607 from '../assets/pallet-warehouse-mock/tertiary/cate-1032607.png'
import iconC1688_1032610 from '../assets/pallet-warehouse-mock/tertiary/cate-1032610.png'
import iconC1688_1047076 from '../assets/pallet-warehouse-mock/tertiary/cate-1047076.png'
import iconC1688_1036641 from '../assets/pallet-warehouse-mock/tertiary/cate-1036641.png'
import iconC1688_1036640 from '../assets/pallet-warehouse-mock/tertiary/cate-1036640.png'
import iconC1688_10445 from '../assets/pallet-warehouse-mock/tertiary/cate-10445.png'
import iconC1688_1046739 from '../assets/pallet-warehouse-mock/tertiary/cate-1046739.png'
import iconC1688_1033756 from '../assets/pallet-warehouse-mock/tertiary/cate-1033756.png'
import iconC1688_1338 from '../assets/pallet-warehouse-mock/tertiary/cate-1338.png'
import iconC1688_1354 from '../assets/pallet-warehouse-mock/tertiary/cate-1354.png'
import iconC1688_1740 from '../assets/pallet-warehouse-mock/tertiary/cate-1740.png'
import iconC1688_1046743 from '../assets/pallet-warehouse-mock/tertiary/cate-1046743.png'
import iconC1688_122458001 from '../assets/pallet-warehouse-mock/tertiary/cate-122458001.png'
import iconC1688_1045485 from '../assets/pallet-warehouse-mock/tertiary/cate-1045485.png'
import iconC1688_1046741 from '../assets/pallet-warehouse-mock/tertiary/cate-1046741.png'
import iconC1688_1032628 from '../assets/pallet-warehouse-mock/tertiary/cate-1032628.png'
import iconC1688_1032627 from '../assets/pallet-warehouse-mock/tertiary/cate-1032627.png'
import iconC1688_1032626 from '../assets/pallet-warehouse-mock/tertiary/cate-1032626.png'
import iconC1688_1032629 from '../assets/pallet-warehouse-mock/tertiary/cate-1032629.png'
import iconC1688_1032630 from '../assets/pallet-warehouse-mock/tertiary/cate-1032630.png'
import iconC1688_10424 from '../assets/pallet-warehouse-mock/tertiary/cate-10424.png'
import iconC1688_201134501 from '../assets/pallet-warehouse-mock/tertiary/cate-201134501.png'
import iconC1688_1038386 from '../assets/pallet-warehouse-mock/tertiary/cate-1038386.png'
import iconC1688_1039483 from '../assets/pallet-warehouse-mock/tertiary/cate-1039483.png'
import iconC1688_1032586 from '../assets/pallet-warehouse-mock/tertiary/cate-1032586.png'
import iconC1688_201134401 from '../assets/pallet-warehouse-mock/tertiary/cate-201134401.png'
import iconC1688_1032585 from '../assets/pallet-warehouse-mock/tertiary/cate-1032585.png'
import iconC1688_10423 from '../assets/pallet-warehouse-mock/tertiary/cate-10423.png'
import iconC1688_10426 from '../assets/pallet-warehouse-mock/tertiary/cate-10426.png'
import iconC1688_201134601 from '../assets/pallet-warehouse-mock/tertiary/cate-201134601.png'
import iconC1688_10425 from '../assets/pallet-warehouse-mock/tertiary/cate-10425.png'
import iconC1688_1032621 from '../assets/pallet-warehouse-mock/tertiary/cate-1032621.png'
import iconC1688_1032618 from '../assets/pallet-warehouse-mock/tertiary/cate-1032618.png'
import iconC1688_1032624 from '../assets/pallet-warehouse-mock/tertiary/cate-1032624.png'
import iconC1688_1032625 from '../assets/pallet-warehouse-mock/tertiary/cate-1032625.png'
import iconC1688_1032620 from '../assets/pallet-warehouse-mock/tertiary/cate-1032620.png'
import iconC1688_1032623 from '../assets/pallet-warehouse-mock/tertiary/cate-1032623.png'
import iconC1688_1032622 from '../assets/pallet-warehouse-mock/tertiary/cate-1032622.png'
import iconC1688_1032619 from '../assets/pallet-warehouse-mock/tertiary/cate-1032619.png'
import iconC1688_1036637 from '../assets/pallet-warehouse-mock/tertiary/cate-1036637.png'
import iconC1688_1037967 from '../assets/pallet-warehouse-mock/tertiary/cate-1037967.png'
import iconC1688_127902013 from '../assets/pallet-warehouse-mock/tertiary/cate-127902013.png'
import iconC1688_1037966 from '../assets/pallet-warehouse-mock/tertiary/cate-1037966.png'
import iconC1688_1303 from '../assets/pallet-warehouse-mock/tertiary/cate-1303.png'
import iconC1688_201306904 from '../assets/pallet-warehouse-mock/tertiary/cate-201306904.png'
import iconC1688_127124001 from '../assets/pallet-warehouse-mock/tertiary/cate-127124001.png'
import iconC1688_201232701 from '../assets/pallet-warehouse-mock/tertiary/cate-201232701.png'
import iconC1688_201232303 from '../assets/pallet-warehouse-mock/tertiary/cate-201232303.png'
import iconC1688_1038126 from '../assets/pallet-warehouse-mock/tertiary/cate-1038126.png'
import iconC1688_10407 from '../assets/pallet-warehouse-mock/tertiary/cate-10407.png'
import iconC1688_201607706 from '../assets/pallet-warehouse-mock/tertiary/cate-201607706.png'
import iconC1688_1046083 from '../assets/pallet-warehouse-mock/tertiary/cate-1046083.png'
import iconC1688_201608505 from '../assets/pallet-warehouse-mock/tertiary/cate-201608505.png'
import iconC1688_1032593 from '../assets/pallet-warehouse-mock/tertiary/cate-1032593.png'
import iconC1688_10420 from '../assets/pallet-warehouse-mock/tertiary/cate-10420.png'
import iconC1688_1032587 from '../assets/pallet-warehouse-mock/tertiary/cate-1032587.png'
import iconC1688_10400 from '../assets/pallet-warehouse-mock/tertiary/cate-10400.png'
import iconC1688_10404 from '../assets/pallet-warehouse-mock/tertiary/cate-10404.png'
import iconC1688_1032589 from '../assets/pallet-warehouse-mock/tertiary/cate-1032589.png'
import iconC1688_1309 from '../assets/pallet-warehouse-mock/tertiary/cate-1309.png'
import iconC1688_1032588 from '../assets/pallet-warehouse-mock/tertiary/cate-1032588.png'
import iconC1688_10421 from '../assets/pallet-warehouse-mock/tertiary/cate-10421.png'
import iconC1688_10419 from '../assets/pallet-warehouse-mock/tertiary/cate-10419.png'
import iconC1688_123620022 from '../assets/pallet-warehouse-mock/tertiary/cate-123620022.png'
import iconC1688_1032633 from '../assets/pallet-warehouse-mock/tertiary/cate-1032633.png'
import iconC1688_1032634 from '../assets/pallet-warehouse-mock/tertiary/cate-1032634.png'
import iconC1688_1036633 from '../assets/pallet-warehouse-mock/tertiary/cate-1036633.png'
import iconC1688_1032632 from '../assets/pallet-warehouse-mock/tertiary/cate-1032632.png'
import iconC1688_1032635 from '../assets/pallet-warehouse-mock/tertiary/cate-1032635.png'
import iconC1688_1032636 from '../assets/pallet-warehouse-mock/tertiary/cate-1032636.png'
import iconC1688_1032631 from '../assets/pallet-warehouse-mock/tertiary/cate-1032631.png'
import iconC1688_1032638 from '../assets/pallet-warehouse-mock/tertiary/cate-1032638.png'
import iconC1688_1208 from '../assets/pallet-warehouse-mock/tertiary/cate-1208.png'
import iconC1688_1032637 from '../assets/pallet-warehouse-mock/tertiary/cate-1032637.png'
import iconC1688_1036802 from '../assets/pallet-warehouse-mock/tertiary/cate-1036802.png'
import iconC1688_1046307 from '../assets/pallet-warehouse-mock/tertiary/cate-1046307.png'
import iconC1688_1353 from '../assets/pallet-warehouse-mock/tertiary/cate-1353.png'
import iconC1688_1035774 from '../assets/pallet-warehouse-mock/tertiary/cate-1035774.png'
import iconC1688_3101 from '../assets/pallet-warehouse-mock/tertiary/cate-3101.png'
import iconC1688_3107 from '../assets/pallet-warehouse-mock/tertiary/cate-3107.png'
import iconC1688_3106 from '../assets/pallet-warehouse-mock/tertiary/cate-3106.png'
import iconC1688_3102 from '../assets/pallet-warehouse-mock/tertiary/cate-3102.png'
import iconC1688_3109 from '../assets/pallet-warehouse-mock/tertiary/cate-3109.png'
import iconC1688_3105 from '../assets/pallet-warehouse-mock/tertiary/cate-3105.png'
import iconC1688_1040691 from '../assets/pallet-warehouse-mock/tertiary/cate-1040691.png'
import iconC1688_1040692 from '../assets/pallet-warehouse-mock/tertiary/cate-1040692.png'
import iconC1688_1037205 from '../assets/pallet-warehouse-mock/tertiary/cate-1037205.png'
import iconC1688_1037204 from '../assets/pallet-warehouse-mock/tertiary/cate-1037204.png'
import iconC1688_1037203 from '../assets/pallet-warehouse-mock/tertiary/cate-1037203.png'
import iconC1688_1037202 from '../assets/pallet-warehouse-mock/tertiary/cate-1037202.png'
import iconC1688_1040693 from '../assets/pallet-warehouse-mock/tertiary/cate-1040693.png'
import iconC1688_1037206 from '../assets/pallet-warehouse-mock/tertiary/cate-1037206.png'
import iconC1688_202013301 from '../assets/pallet-warehouse-mock/tertiary/cate-202013301.png'
import iconC1688_201220717 from '../assets/pallet-warehouse-mock/tertiary/cate-201220717.png'
import iconC1688_122930003 from '../assets/pallet-warehouse-mock/tertiary/cate-122930003.png'
import iconC1688_201162007 from '../assets/pallet-warehouse-mock/tertiary/cate-201162007.png'
import iconC1688_1032650 from '../assets/pallet-warehouse-mock/tertiary/cate-1032650.png'
import iconC1688_122940001 from '../assets/pallet-warehouse-mock/tertiary/cate-122940001.png'
import iconC1688_122312008 from '../assets/pallet-warehouse-mock/tertiary/cate-122312008.png'
import iconC1688_1032645 from '../assets/pallet-warehouse-mock/tertiary/cate-1032645.png'
import iconC1688_122330009 from '../assets/pallet-warehouse-mock/tertiary/cate-122330009.png'
import iconC1688_122374008 from '../assets/pallet-warehouse-mock/tertiary/cate-122374008.png'
import iconC1688_122330010 from '../assets/pallet-warehouse-mock/tertiary/cate-122330010.png'
import iconC1688_122398005 from '../assets/pallet-warehouse-mock/tertiary/cate-122398005.png'
import iconC1688_201346213 from '../assets/pallet-warehouse-mock/tertiary/cate-201346213.png'
import iconC1688_201334520 from '../assets/pallet-warehouse-mock/tertiary/cate-201334520.png'
import iconC1688_201346115 from '../assets/pallet-warehouse-mock/tertiary/cate-201346115.png'
import iconC1688_201336218 from '../assets/pallet-warehouse-mock/tertiary/cate-201336218.png'
import iconC1688_201331325 from '../assets/pallet-warehouse-mock/tertiary/cate-201331325.png'
import iconC1688_201331913 from '../assets/pallet-warehouse-mock/tertiary/cate-201331913.png'
import iconC1688_201340324 from '../assets/pallet-warehouse-mock/tertiary/cate-201340324.png'
import iconC1688_201351057 from '../assets/pallet-warehouse-mock/tertiary/cate-201351057.png'
import iconC1688_201331415 from '../assets/pallet-warehouse-mock/tertiary/cate-201331415.png'
import iconC1688_201355442 from '../assets/pallet-warehouse-mock/tertiary/cate-201355442.png'
import iconC1688_201347602 from '../assets/pallet-warehouse-mock/tertiary/cate-201347602.png'
import iconC1688_201329920 from '../assets/pallet-warehouse-mock/tertiary/cate-201329920.png'
import iconC1688_201331717 from '../assets/pallet-warehouse-mock/tertiary/cate-201331717.png'
import iconC1688_201345120 from '../assets/pallet-warehouse-mock/tertiary/cate-201345120.png'
import iconC1688_201331416 from '../assets/pallet-warehouse-mock/tertiary/cate-201331416.png'
import iconC1688_201334916 from '../assets/pallet-warehouse-mock/tertiary/cate-201334916.png'
import iconC1688_201346413 from '../assets/pallet-warehouse-mock/tertiary/cate-201346413.png'
import iconC1688_201358040 from '../assets/pallet-warehouse-mock/tertiary/cate-201358040.png'
import iconC1688_201335117 from '../assets/pallet-warehouse-mock/tertiary/cate-201335117.png'
import iconC1688_201337119 from '../assets/pallet-warehouse-mock/tertiary/cate-201337119.png'
import iconC1688_201339022 from '../assets/pallet-warehouse-mock/tertiary/cate-201339022.png'
import iconC1688_201338220 from '../assets/pallet-warehouse-mock/tertiary/cate-201338220.png'
import iconC1688_1043671 from '../assets/pallet-warehouse-mock/tertiary/cate-1043671.png'
import iconC1688_1043670 from '../assets/pallet-warehouse-mock/tertiary/cate-1043670.png'
import iconC1688_290313 from '../assets/pallet-warehouse-mock/tertiary/cate-290313.png'
import iconC1688_201135602 from '../assets/pallet-warehouse-mock/tertiary/cate-201135602.png'
import iconC1688_201135801 from '../assets/pallet-warehouse-mock/tertiary/cate-201135801.png'
import iconC1688_201135901 from '../assets/pallet-warehouse-mock/tertiary/cate-201135901.png'

import iconC1688_1043146 from '../assets/pallet-warehouse-mock/tertiary/cate-1043146.png'
import iconC1688_1047903 from '../assets/pallet-warehouse-mock/tertiary/cate-1047903.png'
import iconC1688_617 from '../assets/pallet-warehouse-mock/tertiary/cate-617.png'
import iconC1688_122702010 from '../assets/pallet-warehouse-mock/tertiary/cate-122702010.png'
import iconC1688_1043147 from '../assets/pallet-warehouse-mock/tertiary/cate-1043147.png'
import iconC1688_124184005 from '../assets/pallet-warehouse-mock/tertiary/cate-124184005.png'
import iconC1688_1047996 from '../assets/pallet-warehouse-mock/tertiary/cate-1047996.png'
import iconC1688_1047905 from '../assets/pallet-warehouse-mock/tertiary/cate-1047905.png'
import iconC1688_1043187 from '../assets/pallet-warehouse-mock/tertiary/cate-1043187.png'
import iconC1688_1047904 from '../assets/pallet-warehouse-mock/tertiary/cate-1047904.png'
import iconC1688_201673001 from '../assets/pallet-warehouse-mock/tertiary/cate-201673001.png'
import iconC1688_124196011 from '../assets/pallet-warehouse-mock/tertiary/cate-124196011.png'
import iconC1688_124188009 from '../assets/pallet-warehouse-mock/tertiary/cate-124188009.png'
import iconC1688_122702011 from '../assets/pallet-warehouse-mock/tertiary/cate-122702011.png'
import iconC1688_122698012 from '../assets/pallet-warehouse-mock/tertiary/cate-122698012.png'
import iconC1688_201833817 from '../assets/pallet-warehouse-mock/tertiary/cate-201833817.png'
import iconC1688_122710005 from '../assets/pallet-warehouse-mock/tertiary/cate-122710005.png'
import iconC1688_201627952 from '../assets/pallet-warehouse-mock/tertiary/cate-201627952.png'
import iconC1688_123698002 from '../assets/pallet-warehouse-mock/tertiary/cate-123698002.png'
import iconC1688_122698010 from '../assets/pallet-warehouse-mock/tertiary/cate-122698010.png'
import iconC1688_201276345 from '../assets/pallet-warehouse-mock/tertiary/cate-201276345.png'
import iconC1688_121378005 from '../assets/pallet-warehouse-mock/tertiary/cate-121378005.png'
import iconC1688_201268187 from '../assets/pallet-warehouse-mock/tertiary/cate-201268187.png'
import iconC1688_201301708 from '../assets/pallet-warehouse-mock/tertiary/cate-201301708.png'
import iconC1688_201838405 from '../assets/pallet-warehouse-mock/tertiary/cate-201838405.png'
import iconC1688_201643601 from '../assets/pallet-warehouse-mock/tertiary/cate-201643601.png'
import iconC1688_201307705 from '../assets/pallet-warehouse-mock/tertiary/cate-201307705.png'
import iconC1688_123696003 from '../assets/pallet-warehouse-mock/tertiary/cate-123696003.png'
import iconC1688_1043518 from '../assets/pallet-warehouse-mock/tertiary/cate-1043518.png'
import iconC1688_122700011 from '../assets/pallet-warehouse-mock/tertiary/cate-122700011.png'
import iconC1688_124188010 from '../assets/pallet-warehouse-mock/tertiary/cate-124188010.png'
import iconC1688_201689503 from '../assets/pallet-warehouse-mock/tertiary/cate-201689503.png'
import iconC1688_122668001 from '../assets/pallet-warehouse-mock/tertiary/cate-122668001.png'
import iconC1688_201614301 from '../assets/pallet-warehouse-mock/tertiary/cate-201614301.png'
import iconC1688_201775701 from '../assets/pallet-warehouse-mock/tertiary/cate-201775701.png'
import iconC1688_201707502 from '../assets/pallet-warehouse-mock/tertiary/cate-201707502.png'
import iconC1688_201352854 from '../assets/pallet-warehouse-mock/tertiary/cate-201352854.png'
import iconC1688_201700201 from '../assets/pallet-warehouse-mock/tertiary/cate-201700201.png'
import iconC1688_122708001 from '../assets/pallet-warehouse-mock/tertiary/cate-122708001.png'
import iconC1688_124908003 from '../assets/pallet-warehouse-mock/tertiary/cate-124908003.png'
import iconC1688_201710303 from '../assets/pallet-warehouse-mock/tertiary/cate-201710303.png'
import iconC1688_201863905 from '../assets/pallet-warehouse-mock/tertiary/cate-201863905.png'
import iconC1688_201682509 from '../assets/pallet-warehouse-mock/tertiary/cate-201682509.png'
import iconC1688_201308207 from '../assets/pallet-warehouse-mock/tertiary/cate-201308207.png'
import iconC1688_201306209 from '../assets/pallet-warehouse-mock/tertiary/cate-201306209.png'
import iconC1688_201768402 from '../assets/pallet-warehouse-mock/tertiary/cate-201768402.png'
import iconC1688_201310305 from '../assets/pallet-warehouse-mock/tertiary/cate-201310305.png'
import iconC1688_201879603 from '../assets/pallet-warehouse-mock/tertiary/cate-201879603.png'
import iconC1688_201791401 from '../assets/pallet-warehouse-mock/tertiary/cate-201791401.png'
import iconC1688_124186017 from '../assets/pallet-warehouse-mock/tertiary/cate-124186017.png'
import iconC1688_201353465 from '../assets/pallet-warehouse-mock/tertiary/cate-201353465.png'
import iconC1688_201308304 from '../assets/pallet-warehouse-mock/tertiary/cate-201308304.png'
import iconC1688_1036627 from '../assets/pallet-warehouse-mock/tertiary/cate-1036627.png'
import iconC1688_10060 from '../assets/pallet-warehouse-mock/tertiary/cate-10060.png'
import iconC1688_612 from '../assets/pallet-warehouse-mock/tertiary/cate-612.png'
import iconC1688_124186016 from '../assets/pallet-warehouse-mock/tertiary/cate-124186016.png'
import iconC1688_1047890 from '../assets/pallet-warehouse-mock/tertiary/cate-1047890.png'
import iconC1688_1042452 from '../assets/pallet-warehouse-mock/tertiary/cate-1042452.png'
import iconC1688_1041225 from '../assets/pallet-warehouse-mock/tertiary/cate-1041225.png'
import iconC1688_606 from '../assets/pallet-warehouse-mock/tertiary/cate-606.png'
import iconC1688_201697203 from '../assets/pallet-warehouse-mock/tertiary/cate-201697203.png'
import iconC1688_1047271 from '../assets/pallet-warehouse-mock/tertiary/cate-1047271.png'
import iconC1688_621 from '../assets/pallet-warehouse-mock/tertiary/cate-621.png'
import iconC1688_122704005 from '../assets/pallet-warehouse-mock/tertiary/cate-122704005.png'
import iconC1688_201304304 from '../assets/pallet-warehouse-mock/tertiary/cate-201304304.png'
import iconC1688_122700009 from '../assets/pallet-warehouse-mock/tertiary/cate-122700009.png'
import iconC1688_10144 from '../assets/pallet-warehouse-mock/tertiary/cate-10144.png'
import iconC1688_637 from '../assets/pallet-warehouse-mock/tertiary/cate-637.png'
import iconC1688_201901405 from '../assets/pallet-warehouse-mock/tertiary/cate-201901405.png'
import iconC1688_122704006 from '../assets/pallet-warehouse-mock/tertiary/cate-122704006.png'
import iconC1688_125728004 from '../assets/pallet-warehouse-mock/tertiary/cate-125728004.png'
import iconC1688_639 from '../assets/pallet-warehouse-mock/tertiary/cate-639.png'
import iconC1688_201335230 from '../assets/pallet-warehouse-mock/tertiary/cate-201335230.png'
import iconC1688_636 from '../assets/pallet-warehouse-mock/tertiary/cate-636.png'
import iconC1688_122704007 from '../assets/pallet-warehouse-mock/tertiary/cate-122704007.png'
import iconC1688_1036629 from '../assets/pallet-warehouse-mock/tertiary/cate-1036629.png'
import iconC1688_201345701 from '../assets/pallet-warehouse-mock/tertiary/cate-201345701.png'
import iconC1688_121428003 from '../assets/pallet-warehouse-mock/tertiary/cate-121428003.png'
import iconC1688_1032729 from '../assets/pallet-warehouse-mock/tertiary/cate-1032729.png'
import iconC1688_1043799 from '../assets/pallet-warehouse-mock/tertiary/cate-1043799.png'
import iconC1688_124256011 from '../assets/pallet-warehouse-mock/tertiary/cate-124256011.png'
import iconC1688_1047075 from '../assets/pallet-warehouse-mock/tertiary/cate-1047075.png'
import iconC1688_201699701 from '../assets/pallet-warehouse-mock/tertiary/cate-201699701.png'
import iconC1688_605 from '../assets/pallet-warehouse-mock/tertiary/cate-605.png'
import iconC1688_124736039 from '../assets/pallet-warehouse-mock/tertiary/cate-124736039.png'
import iconC1688_1047074 from '../assets/pallet-warehouse-mock/tertiary/cate-1047074.png'
import iconC1688_201303607 from '../assets/pallet-warehouse-mock/tertiary/cate-201303607.png'
import iconC1688_638 from '../assets/pallet-warehouse-mock/tertiary/cate-638.png'
import iconC1688_1036909 from '../assets/pallet-warehouse-mock/tertiary/cate-1036909.png'
import iconC1688_201340126 from '../assets/pallet-warehouse-mock/tertiary/cate-201340126.png'
import iconC1688_121430002 from '../assets/pallet-warehouse-mock/tertiary/cate-121430002.png'
import iconC1688_124256009 from '../assets/pallet-warehouse-mock/tertiary/cate-124256009.png'
import iconC1688_124186013 from '../assets/pallet-warehouse-mock/tertiary/cate-124186013.png'
import iconC1688_201910504 from '../assets/pallet-warehouse-mock/tertiary/cate-201910504.png'
import iconC1688_124736038 from '../assets/pallet-warehouse-mock/tertiary/cate-124736038.png'
import iconC1688_1032780 from '../assets/pallet-warehouse-mock/tertiary/cate-1032780.png'
import iconC1688_649 from '../assets/pallet-warehouse-mock/tertiary/cate-649.png'
import iconC1688_123618006 from '../assets/pallet-warehouse-mock/tertiary/cate-123618006.png'
import iconC1688_1036628 from '../assets/pallet-warehouse-mock/tertiary/cate-1036628.png'
import iconC1688_201601307 from '../assets/pallet-warehouse-mock/tertiary/cate-201601307.png'
import iconC1688_201309907 from '../assets/pallet-warehouse-mock/tertiary/cate-201309907.png'
import iconC1688_201338903 from '../assets/pallet-warehouse-mock/tertiary/cate-201338903.png'
import iconC1688_201302507 from '../assets/pallet-warehouse-mock/tertiary/cate-201302507.png'
import iconC1688_1047895 from '../assets/pallet-warehouse-mock/tertiary/cate-1047895.png'
import iconC1688_1047884 from '../assets/pallet-warehouse-mock/tertiary/cate-1047884.png'
import iconC1688_123646002 from '../assets/pallet-warehouse-mock/tertiary/cate-123646002.png'
import iconC1688_124744033 from '../assets/pallet-warehouse-mock/tertiary/cate-124744033.png'
import iconC1688_124184004 from '../assets/pallet-warehouse-mock/tertiary/cate-124184004.png'
import iconC1688_201307105 from '../assets/pallet-warehouse-mock/tertiary/cate-201307105.png'
import iconC1688_201691803 from '../assets/pallet-warehouse-mock/tertiary/cate-201691803.png'
import iconC1688_201333005 from '../assets/pallet-warehouse-mock/tertiary/cate-201333005.png'
import iconC1688_201331304 from '../assets/pallet-warehouse-mock/tertiary/cate-201331304.png'
import iconC1688_124196010 from '../assets/pallet-warehouse-mock/tertiary/cate-124196010.png'
import iconC1688_201334904 from '../assets/pallet-warehouse-mock/tertiary/cate-201334904.png'
import iconC1688_201308208 from '../assets/pallet-warehouse-mock/tertiary/cate-201308208.png'
import iconC1688_124256010 from '../assets/pallet-warehouse-mock/tertiary/cate-124256010.png'
import iconC1688_201306210 from '../assets/pallet-warehouse-mock/tertiary/cate-201306210.png'
import iconC1688_122722005 from '../assets/pallet-warehouse-mock/tertiary/cate-122722005.png'
import iconC1688_1047995 from '../assets/pallet-warehouse-mock/tertiary/cate-1047995.png'
import iconC1688_121372002 from '../assets/pallet-warehouse-mock/tertiary/cate-121372002.png'
import iconC1688_201339310 from '../assets/pallet-warehouse-mock/tertiary/cate-201339310.png'
import iconC1688_201694303 from '../assets/pallet-warehouse-mock/tertiary/cate-201694303.png'
import iconC1688_123620010 from '../assets/pallet-warehouse-mock/tertiary/cate-123620010.png'
import iconC1688_201338604 from '../assets/pallet-warehouse-mock/tertiary/cate-201338604.png'
import iconC1688_1047984 from '../assets/pallet-warehouse-mock/tertiary/cate-1047984.png'
import iconC1688_1047991 from '../assets/pallet-warehouse-mock/tertiary/cate-1047991.png'
import iconC1688_1045066 from '../assets/pallet-warehouse-mock/tertiary/cate-1045066.png'
import iconC1688_1047994 from '../assets/pallet-warehouse-mock/tertiary/cate-1047994.png'
import iconC1688_124194011 from '../assets/pallet-warehouse-mock/tertiary/cate-124194011.png'
import iconC1688_1048010 from '../assets/pallet-warehouse-mock/tertiary/cate-1048010.png'
import iconC1688_121374004 from '../assets/pallet-warehouse-mock/tertiary/cate-121374004.png'
import iconC1688_619 from '../assets/pallet-warehouse-mock/tertiary/cate-619.png'
import iconC1688_122214003 from '../assets/pallet-warehouse-mock/tertiary/cate-122214003.png'
import iconC1688_122706007 from '../assets/pallet-warehouse-mock/tertiary/cate-122706007.png'
import iconC1688_201966601 from '../assets/pallet-warehouse-mock/tertiary/cate-201966601.png'
import iconC1688_1047019 from '../assets/pallet-warehouse-mock/tertiary/cate-1047019.png'
import iconC1688_124196005 from '../assets/pallet-warehouse-mock/tertiary/cate-124196005.png'
import iconC1688_1041748 from '../assets/pallet-warehouse-mock/tertiary/cate-1041748.png'
import iconC1688_1047993 from '../assets/pallet-warehouse-mock/tertiary/cate-1047993.png'
import iconC1688_201869404 from '../assets/pallet-warehouse-mock/tertiary/cate-201869404.png'
import iconC1688_201336116 from '../assets/pallet-warehouse-mock/tertiary/cate-201336116.png'
import iconC1688_1047983 from '../assets/pallet-warehouse-mock/tertiary/cate-1047983.png'
import iconC1688_124194010 from '../assets/pallet-warehouse-mock/tertiary/cate-124194010.png'
import iconC1688_122702007 from '../assets/pallet-warehouse-mock/tertiary/cate-122702007.png'
import iconC1688_124186015 from '../assets/pallet-warehouse-mock/tertiary/cate-124186015.png'
import iconC1688_124186014 from '../assets/pallet-warehouse-mock/tertiary/cate-124186014.png'
import iconC1688_1032270 from '../assets/pallet-warehouse-mock/tertiary/cate-1032270.png'
import iconC1688_201859603 from '../assets/pallet-warehouse-mock/tertiary/cate-201859603.png'
import iconC1688_202054405 from '../assets/pallet-warehouse-mock/tertiary/cate-202054405.png'
import iconC1688_124190008 from '../assets/pallet-warehouse-mock/tertiary/cate-124190008.png'
import iconC1688_122702008 from '../assets/pallet-warehouse-mock/tertiary/cate-122702008.png'
import iconC1688_122722004 from '../assets/pallet-warehouse-mock/tertiary/cate-122722004.png'
import iconC1688_201338617 from '../assets/pallet-warehouse-mock/tertiary/cate-201338617.png'
import iconC1688_121428002 from '../assets/pallet-warehouse-mock/tertiary/cate-121428002.png'
import iconC1688_624 from '../assets/pallet-warehouse-mock/tertiary/cate-624.png'
import iconC1688_1036626 from '../assets/pallet-warehouse-mock/tertiary/cate-1036626.png'
import iconC1688_124190009 from '../assets/pallet-warehouse-mock/tertiary/cate-124190009.png'
import iconC1688_1047979 from '../assets/pallet-warehouse-mock/tertiary/cate-1047979.png'
import iconC1688_1032809 from '../assets/pallet-warehouse-mock/tertiary/cate-1032809.png'
import iconC1688_1047977 from '../assets/pallet-warehouse-mock/tertiary/cate-1047977.png'
import iconC1688_613 from '../assets/pallet-warehouse-mock/tertiary/cate-613.png'
import iconC1688_1550 from '../assets/pallet-warehouse-mock/tertiary/cate-1550.png'
import iconC1688_1041210 from '../assets/pallet-warehouse-mock/tertiary/cate-1041210.png'
import iconC1688_608 from '../assets/pallet-warehouse-mock/tertiary/cate-608.png'
import iconC1688_123618007 from '../assets/pallet-warehouse-mock/tertiary/cate-123618007.png'
import iconC1688_121430001 from '../assets/pallet-warehouse-mock/tertiary/cate-121430001.png'
import iconC1688_124186012 from '../assets/pallet-warehouse-mock/tertiary/cate-124186012.png'
import iconC1688_201693603 from '../assets/pallet-warehouse-mock/tertiary/cate-201693603.png'
import iconC1688_124936001 from '../assets/pallet-warehouse-mock/tertiary/cate-124936001.png'
import iconC1688_10326 from '../assets/pallet-warehouse-mock/tertiary/cate-10326.png'
import iconC1688_610 from '../assets/pallet-warehouse-mock/tertiary/cate-610.png'
import iconC1688_201301710 from '../assets/pallet-warehouse-mock/tertiary/cate-201301710.png'
import iconC1688_124188008 from '../assets/pallet-warehouse-mock/tertiary/cate-124188008.png'
import iconC1688_201694001 from '../assets/pallet-warehouse-mock/tertiary/cate-201694001.png'
import iconC1688_609 from '../assets/pallet-warehouse-mock/tertiary/cate-609.png'
import iconC1688_201925601 from '../assets/pallet-warehouse-mock/tertiary/cate-201925601.png'
import iconC1688_643 from '../assets/pallet-warehouse-mock/tertiary/cate-643.png'
import iconC1688_201304503 from '../assets/pallet-warehouse-mock/tertiary/cate-201304503.png'
import iconC1688_121376003 from '../assets/pallet-warehouse-mock/tertiary/cate-121376003.png'
import iconC1688_201684113 from '../assets/pallet-warehouse-mock/tertiary/cate-201684113.png'
import iconC1688_124954001 from '../assets/pallet-warehouse-mock/tertiary/cate-124954001.png'
import iconC1688_121374003 from '../assets/pallet-warehouse-mock/tertiary/cate-121374003.png'
import iconC1688_201273557 from '../assets/pallet-warehouse-mock/tertiary/cate-201273557.png'
import iconC1688_124256008 from '../assets/pallet-warehouse-mock/tertiary/cate-124256008.png'
import iconC1688_647 from '../assets/pallet-warehouse-mock/tertiary/cate-647.png'
import iconC1688_201303305 from '../assets/pallet-warehouse-mock/tertiary/cate-201303305.png'
import iconC1688_201331605 from '../assets/pallet-warehouse-mock/tertiary/cate-201331605.png'
import iconC1688_633 from '../assets/pallet-warehouse-mock/tertiary/cate-633.png'
import iconC1688_201304106 from '../assets/pallet-warehouse-mock/tertiary/cate-201304106.png'
import iconC1688_201354845 from '../assets/pallet-warehouse-mock/tertiary/cate-201354845.png'
import iconC1688_201349937 from '../assets/pallet-warehouse-mock/tertiary/cate-201349937.png'
import iconC1688_201301808 from '../assets/pallet-warehouse-mock/tertiary/cate-201301808.png'
import iconC1688_201661701 from '../assets/pallet-warehouse-mock/tertiary/cate-201661701.png'
import iconC1688_201331604 from '../assets/pallet-warehouse-mock/tertiary/cate-201331604.png'
import iconC1688_201335506 from '../assets/pallet-warehouse-mock/tertiary/cate-201335506.png'
import iconC1688_201332404 from '../assets/pallet-warehouse-mock/tertiary/cate-201332404.png'
import iconC1688_201348202 from '../assets/pallet-warehouse-mock/tertiary/cate-201348202.png'
import iconC1688_10331 from '../assets/pallet-warehouse-mock/tertiary/cate-10331.png'
import iconC1688_122708008 from '../assets/pallet-warehouse-mock/tertiary/cate-122708008.png'
import iconC1688_1047144 from '../assets/pallet-warehouse-mock/tertiary/cate-1047144.png'
import iconC1688_122710004 from '../assets/pallet-warehouse-mock/tertiary/cate-122710004.png'
import iconC1688_201275550 from '../assets/pallet-warehouse-mock/tertiary/cate-201275550.png'
import iconC1688_124736040 from '../assets/pallet-warehouse-mock/tertiary/cate-124736040.png'
import iconC1688_121432002 from '../assets/pallet-warehouse-mock/tertiary/cate-121432002.png'
import iconC1688_122704009 from '../assets/pallet-warehouse-mock/tertiary/cate-122704009.png'
import iconC1688_122700010 from '../assets/pallet-warehouse-mock/tertiary/cate-122700010.png'
import iconC1688_122668004 from '../assets/pallet-warehouse-mock/tertiary/cate-122668004.png'
import iconC1688_124952002 from '../assets/pallet-warehouse-mock/tertiary/cate-124952002.png'
import iconC1688_1036631 from '../assets/pallet-warehouse-mock/tertiary/cate-1036631.png'
import iconC1688_121378004 from '../assets/pallet-warehouse-mock/tertiary/cate-121378004.png'
import iconC1688_201335604 from '../assets/pallet-warehouse-mock/tertiary/cate-201335604.png'
import iconC1688_1047105 from '../assets/pallet-warehouse-mock/tertiary/cate-1047105.png'
import iconC1688_124744032 from '../assets/pallet-warehouse-mock/tertiary/cate-124744032.png'
import iconC1688_1047133 from '../assets/pallet-warehouse-mock/tertiary/cate-1047133.png'
import iconC1688_122702009 from '../assets/pallet-warehouse-mock/tertiary/cate-122702009.png'
import iconC1688_645 from '../assets/pallet-warehouse-mock/tertiary/cate-645.png'
import iconC1688_122704008 from '../assets/pallet-warehouse-mock/tertiary/cate-122704008.png'
import iconC1688_201873001 from '../assets/pallet-warehouse-mock/tertiary/cate-201873001.png'
import iconC1688_124734038 from '../assets/pallet-warehouse-mock/tertiary/cate-124734038.png'
import iconC1688_201671401 from '../assets/pallet-warehouse-mock/tertiary/cate-201671401.png'
import iconC1688_123662001 from '../assets/pallet-warehouse-mock/tertiary/cate-123662001.png'
import iconC1688_201306603 from '../assets/pallet-warehouse-mock/tertiary/cate-201306603.png'
import iconC1688_122698013 from '../assets/pallet-warehouse-mock/tertiary/cate-122698013.png'
import iconC1688_122702012 from '../assets/pallet-warehouse-mock/tertiary/cate-122702012.png'
import iconC1688_1031601 from '../assets/pallet-warehouse-mock/tertiary/cate-1031601.png'
import iconC1688_122706010 from '../assets/pallet-warehouse-mock/tertiary/cate-122706010.png'
import iconC1688_201633768 from '../assets/pallet-warehouse-mock/tertiary/cate-201633768.png'
import iconC1688_122708009 from '../assets/pallet-warehouse-mock/tertiary/cate-122708009.png'
import iconC1688_201360240 from '../assets/pallet-warehouse-mock/tertiary/cate-201360240.png'
import iconC1688_122704011 from '../assets/pallet-warehouse-mock/tertiary/cate-122704011.png'
import iconC1688_124896001 from '../assets/pallet-warehouse-mock/tertiary/cate-124896001.png'
import iconC1688_1047906 from '../assets/pallet-warehouse-mock/tertiary/cate-1047906.png'
import iconC1688_201610906 from '../assets/pallet-warehouse-mock/tertiary/cate-201610906.png'
import iconC1688_201671501 from '../assets/pallet-warehouse-mock/tertiary/cate-201671501.png'
import iconC1688_122704010 from '../assets/pallet-warehouse-mock/tertiary/cate-122704010.png'
import iconC1688_1831 from '../assets/pallet-warehouse-mock/tertiary/cate-1831.png'
import iconC1688_201340503 from '../assets/pallet-warehouse-mock/tertiary/cate-201340503.png'
import iconC1688_201857601 from '../assets/pallet-warehouse-mock/tertiary/cate-201857601.png'
import iconC1688_122668005 from '../assets/pallet-warehouse-mock/tertiary/cate-122668005.png'
import iconC1688_122700012 from '../assets/pallet-warehouse-mock/tertiary/cate-122700012.png'
import iconC1688_201354545 from '../assets/pallet-warehouse-mock/tertiary/cate-201354545.png'
import iconC1688_121428004 from '../assets/pallet-warehouse-mock/tertiary/cate-121428004.png'
import iconC1688_201884006 from '../assets/pallet-warehouse-mock/tertiary/cate-201884006.png'
import iconC1688_201834701 from '../assets/pallet-warehouse-mock/tertiary/cate-201834701.png'
import iconC1688_124934001 from '../assets/pallet-warehouse-mock/tertiary/cate-124934001.png'
import iconC1688_122708010 from '../assets/pallet-warehouse-mock/tertiary/cate-122708010.png'
import iconC1688_122710006 from '../assets/pallet-warehouse-mock/tertiary/cate-122710006.png'
import iconC1688_201693002 from '../assets/pallet-warehouse-mock/tertiary/cate-201693002.png'
import iconC1688_201891501 from '../assets/pallet-warehouse-mock/tertiary/cate-201891501.png'
import iconC1688_124878002 from '../assets/pallet-warehouse-mock/tertiary/cate-124878002.png'
import iconC1688_124736001 from '../assets/pallet-warehouse-mock/tertiary/cate-124736001.png'
import iconC1688_201303406 from '../assets/pallet-warehouse-mock/tertiary/cate-201303406.png'
import iconC1688_1045060 from '../assets/pallet-warehouse-mock/tertiary/cate-1045060.png'
import iconC1688_1033348 from '../assets/pallet-warehouse-mock/tertiary/cate-1033348.png'
import iconC1688_122698011 from '../assets/pallet-warehouse-mock/tertiary/cate-122698011.png'
import iconC1688_1047411 from '../assets/pallet-warehouse-mock/tertiary/cate-1047411.png'
import iconC1688_1032733 from '../assets/pallet-warehouse-mock/tertiary/cate-1032733.png'
import iconC1688_1047405 from '../assets/pallet-warehouse-mock/tertiary/cate-1047405.png'
import iconC1688_1047426 from '../assets/pallet-warehouse-mock/tertiary/cate-1047426.png'
import iconC1688_614 from '../assets/pallet-warehouse-mock/tertiary/cate-614.png'
import iconC1688_122706009 from '../assets/pallet-warehouse-mock/tertiary/cate-122706009.png'
import iconC1688_640 from '../assets/pallet-warehouse-mock/tertiary/cate-640.png'
import iconC1688_1047396 from '../assets/pallet-warehouse-mock/tertiary/cate-1047396.png'
import iconC1688_1047402 from '../assets/pallet-warehouse-mock/tertiary/cate-1047402.png'
import iconC1688_1047394 from '../assets/pallet-warehouse-mock/tertiary/cate-1047394.png'
import iconC1688_1047429 from '../assets/pallet-warehouse-mock/tertiary/cate-1047429.png'
import iconC1688_121430003 from '../assets/pallet-warehouse-mock/tertiary/cate-121430003.png'
import iconC1688_122706008 from '../assets/pallet-warehouse-mock/tertiary/cate-122706008.png'
import iconC1688_1047424 from '../assets/pallet-warehouse-mock/tertiary/cate-1047424.png'
import iconC1688_201866704 from '../assets/pallet-warehouse-mock/tertiary/cate-201866704.png'
import iconC1688_641 from '../assets/pallet-warehouse-mock/tertiary/cate-641.png'
import iconC1688_122698007 from '../assets/pallet-warehouse-mock/tertiary/cate-122698007.png'
import iconC1688_122698008 from '../assets/pallet-warehouse-mock/tertiary/cate-122698008.png'
import iconC1688_616 from '../assets/pallet-warehouse-mock/tertiary/cate-616.png'
import iconC1688_124960004 from '../assets/pallet-warehouse-mock/tertiary/cate-124960004.png'
import iconC1688_1035664 from '../assets/pallet-warehouse-mock/tertiary/cate-1035664.png'
import iconC1688_124952007 from '../assets/pallet-warehouse-mock/tertiary/cate-124952007.png'
import iconC1688_122698009 from '../assets/pallet-warehouse-mock/tertiary/cate-122698009.png'
import iconC1688_121378003 from '../assets/pallet-warehouse-mock/tertiary/cate-121378003.png'
import iconC1688_121378002 from '../assets/pallet-warehouse-mock/tertiary/cate-121378002.png'
import iconC1688_201857605 from '../assets/pallet-warehouse-mock/tertiary/cate-201857605.png'
import iconC1688_122668003 from '../assets/pallet-warehouse-mock/tertiary/cate-122668003.png'
import iconC1688_121372003 from '../assets/pallet-warehouse-mock/tertiary/cate-121372003.png'
import iconC1688_201692502 from '../assets/pallet-warehouse-mock/tertiary/cate-201692502.png'
import iconC1688_121432001 from '../assets/pallet-warehouse-mock/tertiary/cate-121432001.png'
import iconC1688_201867502 from '../assets/pallet-warehouse-mock/tertiary/cate-201867502.png'
import iconC1688_1041264 from '../assets/pallet-warehouse-mock/tertiary/cate-1041264.png'
import iconC1688_201331305 from '../assets/pallet-warehouse-mock/tertiary/cate-201331305.png'
import iconC1688_122710003 from '../assets/pallet-warehouse-mock/tertiary/cate-122710003.png'
import iconC1688_201861602 from '../assets/pallet-warehouse-mock/tertiary/cate-201861602.png'
import iconC1688_201858303 from '../assets/pallet-warehouse-mock/tertiary/cate-201858303.png'
import iconC1688_201689104 from '../assets/pallet-warehouse-mock/tertiary/cate-201689104.png'
import iconC1688_201873601 from '../assets/pallet-warehouse-mock/tertiary/cate-201873601.png'
import iconC1688_201866303 from '../assets/pallet-warehouse-mock/tertiary/cate-201866303.png'
import iconC1688_1047090 from '../assets/pallet-warehouse-mock/tertiary/cate-1047090.png'
import iconC1688_201862305 from '../assets/pallet-warehouse-mock/tertiary/cate-201862305.png'
import iconC1688_201873101 from '../assets/pallet-warehouse-mock/tertiary/cate-201873101.png'
import iconC1688_1043805 from '../assets/pallet-warehouse-mock/tertiary/cate-1043805.png'
import iconC1688_1043779 from '../assets/pallet-warehouse-mock/tertiary/cate-1043779.png'
import iconC1688_123868001 from '../assets/pallet-warehouse-mock/tertiary/cate-123868001.png'
import iconC1688_124956001 from '../assets/pallet-warehouse-mock/tertiary/cate-124956001.png'
import iconC1688_124960002 from '../assets/pallet-warehouse-mock/tertiary/cate-124960002.png'
import iconC1688_122984007 from '../assets/pallet-warehouse-mock/tertiary/cate-122984007.png'
import iconC1688_201956504 from '../assets/pallet-warehouse-mock/tertiary/cate-201956504.png'
import iconC1688_201973001 from '../assets/pallet-warehouse-mock/tertiary/cate-201973001.png'
import iconC1688_201967802 from '../assets/pallet-warehouse-mock/tertiary/cate-201967802.png'
import iconC1688_201973501 from '../assets/pallet-warehouse-mock/tertiary/cate-201973501.png'
import iconC1688_201973203 from '../assets/pallet-warehouse-mock/tertiary/cate-201973203.png'
import iconC1688_201973401 from '../assets/pallet-warehouse-mock/tertiary/cate-201973401.png'
import iconC1688_201975701 from '../assets/pallet-warehouse-mock/tertiary/cate-201975701.png'
import iconC1688_201973201 from '../assets/pallet-warehouse-mock/tertiary/cate-201973201.png'
import iconC1688_201976301 from '../assets/pallet-warehouse-mock/tertiary/cate-201976301.png'
import iconC1688_201973601 from '../assets/pallet-warehouse-mock/tertiary/cate-201973601.png'
import iconC1688_201973301 from '../assets/pallet-warehouse-mock/tertiary/cate-201973301.png'
import iconC1688_201972701 from '../assets/pallet-warehouse-mock/tertiary/cate-201972701.png'
import iconC1688_201973701 from '../assets/pallet-warehouse-mock/tertiary/cate-201973701.png'
import iconC1688_201973101 from '../assets/pallet-warehouse-mock/tertiary/cate-201973101.png'
import iconC1688_201972602 from '../assets/pallet-warehouse-mock/tertiary/cate-201972602.png'
import iconC1688_125012004 from '../assets/pallet-warehouse-mock/tertiary/cate-125012004.png'
import iconC1688_1031833 from '../assets/pallet-warehouse-mock/tertiary/cate-1031833.png'
import iconC1688_290306 from '../assets/pallet-warehouse-mock/tertiary/cate-290306.png'
import iconC1688_122308007 from '../assets/pallet-warehouse-mock/tertiary/cate-122308007.png'
import iconC1688_1048186 from '../assets/pallet-warehouse-mock/tertiary/cate-1048186.png'
import iconC1688_1042207 from '../assets/pallet-warehouse-mock/tertiary/cate-1042207.png'
import iconC1688_1034008 from '../assets/pallet-warehouse-mock/tertiary/cate-1034008.png'
import iconC1688_1046714 from '../assets/pallet-warehouse-mock/tertiary/cate-1046714.png'
import iconC1688_1032353 from '../assets/pallet-warehouse-mock/tertiary/cate-1032353.png'
import iconC1688_1033986 from '../assets/pallet-warehouse-mock/tertiary/cate-1033986.png'
import iconC1688_1033997 from '../assets/pallet-warehouse-mock/tertiary/cate-1033997.png'
import iconC1688_1034001 from '../assets/pallet-warehouse-mock/tertiary/cate-1034001.png'
import iconC1688_201618403 from '../assets/pallet-warehouse-mock/tertiary/cate-201618403.png'
import iconC1688_201686703 from '../assets/pallet-warehouse-mock/tertiary/cate-201686703.png'
import iconC1688_123608002 from '../assets/pallet-warehouse-mock/tertiary/cate-123608002.png'
import iconC1688_1035976 from '../assets/pallet-warehouse-mock/tertiary/cate-1035976.png'
import iconC1688_1034014 from '../assets/pallet-warehouse-mock/tertiary/cate-1034014.png'
import iconC1688_201345601 from '../assets/pallet-warehouse-mock/tertiary/cate-201345601.png'
import iconC1688_1034009 from '../assets/pallet-warehouse-mock/tertiary/cate-1034009.png'
import iconC1688_1032302 from '../assets/pallet-warehouse-mock/tertiary/cate-1032302.png'
import iconC1688_122704001 from '../assets/pallet-warehouse-mock/tertiary/cate-122704001.png'
import iconC1688_1034003 from '../assets/pallet-warehouse-mock/tertiary/cate-1034003.png'
import iconC1688_201891901 from '../assets/pallet-warehouse-mock/tertiary/cate-201891901.png'
import iconC1688_122390006 from '../assets/pallet-warehouse-mock/tertiary/cate-122390006.png'
import iconC1688_1047286 from '../assets/pallet-warehouse-mock/tertiary/cate-1047286.png'
import iconC1688_201877707 from '../assets/pallet-warehouse-mock/tertiary/cate-201877707.png'
import iconC1688_1033998 from '../assets/pallet-warehouse-mock/tertiary/cate-1033998.png'
import iconC1688_201876701 from '../assets/pallet-warehouse-mock/tertiary/cate-201876701.png'
import iconC1688_122340003 from '../assets/pallet-warehouse-mock/tertiary/cate-122340003.png'
import iconC1688_201368501 from '../assets/pallet-warehouse-mock/tertiary/cate-201368501.png'
import iconC1688_201903101 from '../assets/pallet-warehouse-mock/tertiary/cate-201903101.png'
import iconC1688_122310009 from '../assets/pallet-warehouse-mock/tertiary/cate-122310009.png'
import iconC1688_1034011 from '../assets/pallet-warehouse-mock/tertiary/cate-1034011.png'
import iconC1688_1034007 from '../assets/pallet-warehouse-mock/tertiary/cate-1034007.png'
import iconC1688_1034013 from '../assets/pallet-warehouse-mock/tertiary/cate-1034013.png'
import iconC1688_201335004 from '../assets/pallet-warehouse-mock/tertiary/cate-201335004.png'
import iconC1688_124734039 from '../assets/pallet-warehouse-mock/tertiary/cate-124734039.png'
import iconC1688_1034005 from '../assets/pallet-warehouse-mock/tertiary/cate-1034005.png'
import iconC1688_1034010 from '../assets/pallet-warehouse-mock/tertiary/cate-1034010.png'
import iconC1688_201891701 from '../assets/pallet-warehouse-mock/tertiary/cate-201891701.png'
import iconC1688_122312005 from '../assets/pallet-warehouse-mock/tertiary/cate-122312005.png'
import iconC1688_122408001 from '../assets/pallet-warehouse-mock/tertiary/cate-122408001.png'
import iconC1688_10333 from '../assets/pallet-warehouse-mock/tertiary/cate-10333.png'
import iconC1688_1033285 from '../assets/pallet-warehouse-mock/tertiary/cate-1033285.png'
import iconC1688_721 from '../assets/pallet-warehouse-mock/tertiary/cate-721.png'
import iconC1688_1037143 from '../assets/pallet-warehouse-mock/tertiary/cate-1037143.png'
import iconC1688_122398004 from '../assets/pallet-warehouse-mock/tertiary/cate-122398004.png'
import iconC1688_1033280 from '../assets/pallet-warehouse-mock/tertiary/cate-1033280.png'
import iconC1688_1038633 from '../assets/pallet-warehouse-mock/tertiary/cate-1038633.png'
import iconC1688_1033244 from '../assets/pallet-warehouse-mock/tertiary/cate-1033244.png'
import iconC1688_122374005 from '../assets/pallet-warehouse-mock/tertiary/cate-122374005.png'
import iconC1688_124742026 from '../assets/pallet-warehouse-mock/tertiary/cate-124742026.png'
import iconC1688_10250 from '../assets/pallet-warehouse-mock/tertiary/cate-10250.png'
import iconC1688_122364003 from '../assets/pallet-warehouse-mock/tertiary/cate-122364003.png'
import iconC1688_1042865 from '../assets/pallet-warehouse-mock/tertiary/cate-1042865.png'
import iconC1688_124740034 from '../assets/pallet-warehouse-mock/tertiary/cate-124740034.png'
import iconC1688_124776004 from '../assets/pallet-warehouse-mock/tertiary/cate-124776004.png'
import iconC1688_122396005 from '../assets/pallet-warehouse-mock/tertiary/cate-122396005.png'
import iconC1688_124740035 from '../assets/pallet-warehouse-mock/tertiary/cate-124740035.png'
import iconC1688_1033245 from '../assets/pallet-warehouse-mock/tertiary/cate-1033245.png'
import iconC1688_726 from '../assets/pallet-warehouse-mock/tertiary/cate-726.png'
import iconC1688_124736037 from '../assets/pallet-warehouse-mock/tertiary/cate-124736037.png'
import iconC1688_122326005 from '../assets/pallet-warehouse-mock/tertiary/cate-122326005.png'
import iconC1688_122410004 from '../assets/pallet-warehouse-mock/tertiary/cate-122410004.png'
import iconC1688_124734036 from '../assets/pallet-warehouse-mock/tertiary/cate-124734036.png'
import iconC1688_122354010 from '../assets/pallet-warehouse-mock/tertiary/cate-122354010.png'
import iconC1688_201888004 from '../assets/pallet-warehouse-mock/tertiary/cate-201888004.png'
import iconC1688_124742033 from '../assets/pallet-warehouse-mock/tertiary/cate-124742033.png'
import iconC1688_1037734 from '../assets/pallet-warehouse-mock/tertiary/cate-1037734.png'
import iconC1688_201840303 from '../assets/pallet-warehouse-mock/tertiary/cate-201840303.png'
import iconC1688_1042866 from '../assets/pallet-warehouse-mock/tertiary/cate-1042866.png'
import iconC1688_1037144 from '../assets/pallet-warehouse-mock/tertiary/cate-1037144.png'
import iconC1688_201646201 from '../assets/pallet-warehouse-mock/tertiary/cate-201646201.png'
import iconC1688_124734049 from '../assets/pallet-warehouse-mock/tertiary/cate-124734049.png'
import iconC1688_123736002 from '../assets/pallet-warehouse-mock/tertiary/cate-123736002.png'
import iconC1688_1032232 from '../assets/pallet-warehouse-mock/tertiary/cate-1032232.png'
import iconC1688_123758002 from '../assets/pallet-warehouse-mock/tertiary/cate-123758002.png'
import iconC1688_124736049 from '../assets/pallet-warehouse-mock/tertiary/cate-124736049.png'
import iconC1688_123754002 from '../assets/pallet-warehouse-mock/tertiary/cate-123754002.png'
import iconC1688_201329001 from '../assets/pallet-warehouse-mock/tertiary/cate-201329001.png'
import iconC1688_124746028 from '../assets/pallet-warehouse-mock/tertiary/cate-124746028.png'
import iconC1688_124824002 from '../assets/pallet-warehouse-mock/tertiary/cate-124824002.png'
import iconC1688_124736050 from '../assets/pallet-warehouse-mock/tertiary/cate-124736050.png'
import iconC1688_123620002 from '../assets/pallet-warehouse-mock/tertiary/cate-123620002.png'
import iconC1688_123754003 from '../assets/pallet-warehouse-mock/tertiary/cate-123754003.png'
import iconC1688_1032231 from '../assets/pallet-warehouse-mock/tertiary/cate-1032231.png'
import iconC1688_124878003 from '../assets/pallet-warehouse-mock/tertiary/cate-124878003.png'
import iconC1688_124824001 from '../assets/pallet-warehouse-mock/tertiary/cate-124824001.png'
import iconC1688_122374007 from '../assets/pallet-warehouse-mock/tertiary/cate-122374007.png'
import iconC1688_122330006 from '../assets/pallet-warehouse-mock/tertiary/cate-122330006.png'
import iconC1688_124744041 from '../assets/pallet-warehouse-mock/tertiary/cate-124744041.png'
import iconC1688_122180001 from '../assets/pallet-warehouse-mock/tertiary/cate-122180001.png'
import iconC1688_122310007 from '../assets/pallet-warehouse-mock/tertiary/cate-122310007.png'
import iconC1688_124272012 from '../assets/pallet-warehouse-mock/tertiary/cate-124272012.png'
import iconC1688_123758001 from '../assets/pallet-warehouse-mock/tertiary/cate-123758001.png'
import iconC1688_124774003 from '../assets/pallet-warehouse-mock/tertiary/cate-124774003.png'
import iconC1688_124746029 from '../assets/pallet-warehouse-mock/tertiary/cate-124746029.png'
import iconC1688_122364002 from '../assets/pallet-warehouse-mock/tertiary/cate-122364002.png'
import iconC1688_122378004 from '../assets/pallet-warehouse-mock/tertiary/cate-122378004.png'
import iconC1688_122328008 from '../assets/pallet-warehouse-mock/tertiary/cate-122328008.png'
import iconC1688_122346004 from '../assets/pallet-warehouse-mock/tertiary/cate-122346004.png'
import iconC1688_123736003 from '../assets/pallet-warehouse-mock/tertiary/cate-123736003.png'
import iconC1688_124740037 from '../assets/pallet-warehouse-mock/tertiary/cate-124740037.png'
import iconC1688_123756002 from '../assets/pallet-warehouse-mock/tertiary/cate-123756002.png'
import iconC1688_122182001 from '../assets/pallet-warehouse-mock/tertiary/cate-122182001.png'
import iconC1688_122320005 from '../assets/pallet-warehouse-mock/tertiary/cate-122320005.png'
import iconC1688_124812004 from '../assets/pallet-warehouse-mock/tertiary/cate-124812004.png'
import iconC1688_122320006 from '../assets/pallet-warehouse-mock/tertiary/cate-122320006.png'
import iconC1688_124824003 from '../assets/pallet-warehouse-mock/tertiary/cate-124824003.png'
import iconC1688_124810003 from '../assets/pallet-warehouse-mock/tertiary/cate-124810003.png'
import iconC1688_123760001 from '../assets/pallet-warehouse-mock/tertiary/cate-123760001.png'
import iconC1688_122382008 from '../assets/pallet-warehouse-mock/tertiary/cate-122382008.png'
import iconC1688_124744045 from '../assets/pallet-warehouse-mock/tertiary/cate-124744045.png'
import iconC1688_122178001 from '../assets/pallet-warehouse-mock/tertiary/cate-122178001.png'
import iconC1688_124744042 from '../assets/pallet-warehouse-mock/tertiary/cate-124744042.png'
import iconC1688_124746030 from '../assets/pallet-warehouse-mock/tertiary/cate-124746030.png'
import iconC1688_122388004 from '../assets/pallet-warehouse-mock/tertiary/cate-122388004.png'
import iconC1688_124812003 from '../assets/pallet-warehouse-mock/tertiary/cate-124812003.png'
import iconC1688_124810004 from '../assets/pallet-warehouse-mock/tertiary/cate-124810004.png'
import iconC1688_124824004 from '../assets/pallet-warehouse-mock/tertiary/cate-124824004.png'
import iconC1688_124810002 from '../assets/pallet-warehouse-mock/tertiary/cate-124810002.png'
import iconC1688_201360840 from '../assets/pallet-warehouse-mock/tertiary/cate-201360840.png'
import iconC1688_124810006 from '../assets/pallet-warehouse-mock/tertiary/cate-124810006.png'
import iconC1688_121624001 from '../assets/pallet-warehouse-mock/tertiary/cate-121624001.png'
import iconC1688_123758003 from '../assets/pallet-warehouse-mock/tertiary/cate-123758003.png'
import iconC1688_123650001 from '../assets/pallet-warehouse-mock/tertiary/cate-123650001.png'
import iconC1688_123756001 from '../assets/pallet-warehouse-mock/tertiary/cate-123756001.png'
import iconC1688_123760004 from '../assets/pallet-warehouse-mock/tertiary/cate-123760004.png'
import iconC1688_124908002 from '../assets/pallet-warehouse-mock/tertiary/cate-124908002.png'
import iconC1688_124810005 from '../assets/pallet-warehouse-mock/tertiary/cate-124810005.png'
import iconC1688_123752003 from '../assets/pallet-warehouse-mock/tertiary/cate-123752003.png'
import iconC1688_124736033 from '../assets/pallet-warehouse-mock/tertiary/cate-124736033.png'
import iconC1688_123648002 from '../assets/pallet-warehouse-mock/tertiary/cate-123648002.png'
import iconC1688_124582001 from '../assets/pallet-warehouse-mock/tertiary/cate-124582001.png'
import iconC1688_124776006 from '../assets/pallet-warehouse-mock/tertiary/cate-124776006.png'
import iconC1688_1037157 from '../assets/pallet-warehouse-mock/tertiary/cate-1037157.png'
import iconC1688_123752004 from '../assets/pallet-warehouse-mock/tertiary/cate-123752004.png'
import iconC1688_123754005 from '../assets/pallet-warehouse-mock/tertiary/cate-123754005.png'
import iconC1688_124824005 from '../assets/pallet-warehouse-mock/tertiary/cate-124824005.png'
import iconC1688_123752002 from '../assets/pallet-warehouse-mock/tertiary/cate-123752002.png'
import iconC1688_123860004 from '../assets/pallet-warehouse-mock/tertiary/cate-123860004.png'
import iconC1688_123754004 from '../assets/pallet-warehouse-mock/tertiary/cate-123754004.png'
import iconC1688_123736007 from '../assets/pallet-warehouse-mock/tertiary/cate-123736007.png'
import iconC1688_124740027 from '../assets/pallet-warehouse-mock/tertiary/cate-124740027.png'
import iconC1688_124776005 from '../assets/pallet-warehouse-mock/tertiary/cate-124776005.png'
import iconC1688_124580001 from '../assets/pallet-warehouse-mock/tertiary/cate-124580001.png'
import iconC1688_124740028 from '../assets/pallet-warehouse-mock/tertiary/cate-124740028.png'
import iconC1688_124744043 from '../assets/pallet-warehouse-mock/tertiary/cate-124744043.png'
import iconC1688_123754006 from '../assets/pallet-warehouse-mock/tertiary/cate-123754006.png'
import iconC1688_124906001 from '../assets/pallet-warehouse-mock/tertiary/cate-124906001.png'
import iconC1688_124746027 from '../assets/pallet-warehouse-mock/tertiary/cate-124746027.png'
import iconC1688_123756003 from '../assets/pallet-warehouse-mock/tertiary/cate-123756003.png'
import iconC1688_124810007 from '../assets/pallet-warehouse-mock/tertiary/cate-124810007.png'
import iconC1688_201133701 from '../assets/pallet-warehouse-mock/tertiary/cate-201133701.png'
import iconC1688_124746022 from '../assets/pallet-warehouse-mock/tertiary/cate-124746022.png'
import iconC1688_124904002 from '../assets/pallet-warehouse-mock/tertiary/cate-124904002.png'
import iconC1688_124734030 from '../assets/pallet-warehouse-mock/tertiary/cate-124734030.png'
import iconC1688_124806003 from '../assets/pallet-warehouse-mock/tertiary/cate-124806003.png'
import iconC1688_124744046 from '../assets/pallet-warehouse-mock/tertiary/cate-124744046.png'
import iconC1688_124744047 from '../assets/pallet-warehouse-mock/tertiary/cate-124744047.png'
import iconC1688_123736006 from '../assets/pallet-warehouse-mock/tertiary/cate-123736006.png'
import iconC1688_123760002 from '../assets/pallet-warehouse-mock/tertiary/cate-123760002.png'
import iconC1688_123736005 from '../assets/pallet-warehouse-mock/tertiary/cate-123736005.png'
import iconC1688_123758004 from '../assets/pallet-warehouse-mock/tertiary/cate-123758004.png'
import iconC1688_124902001 from '../assets/pallet-warehouse-mock/tertiary/cate-124902001.png'
import iconC1688_123760003 from '../assets/pallet-warehouse-mock/tertiary/cate-123760003.png'
import iconC1688_123736004 from '../assets/pallet-warehouse-mock/tertiary/cate-123736004.png'
import iconC1688_1033286 from '../assets/pallet-warehouse-mock/tertiary/cate-1033286.png'
import iconC1688_122314006 from '../assets/pallet-warehouse-mock/tertiary/cate-122314006.png'
import iconC1688_1033287 from '../assets/pallet-warehouse-mock/tertiary/cate-1033287.png'
import iconC1688_122312006 from '../assets/pallet-warehouse-mock/tertiary/cate-122312006.png'
import iconC1688_724 from '../assets/pallet-warehouse-mock/tertiary/cate-724.png'
import iconC1688_1032781 from '../assets/pallet-warehouse-mock/tertiary/cate-1032781.png'
import iconC1688_1032782 from '../assets/pallet-warehouse-mock/tertiary/cate-1032782.png'
import iconC1688_725 from '../assets/pallet-warehouse-mock/tertiary/cate-725.png'
import iconC1688_1032230 from '../assets/pallet-warehouse-mock/tertiary/cate-1032230.png'
import iconC1688_1032233 from '../assets/pallet-warehouse-mock/tertiary/cate-1032233.png'
import iconC1688_720 from '../assets/pallet-warehouse-mock/tertiary/cate-720.png'
import iconC1688_1032783 from '../assets/pallet-warehouse-mock/tertiary/cate-1032783.png'
import iconC1688_3414 from '../assets/pallet-warehouse-mock/tertiary/cate-3414.png'
import iconC1688_124000001 from '../assets/pallet-warehouse-mock/tertiary/cate-124000001.png'
import iconC1688_704 from '../assets/pallet-warehouse-mock/tertiary/cate-704.png'
import iconC1688_201897101 from '../assets/pallet-warehouse-mock/tertiary/cate-201897101.png'
import iconC1688_122396003 from '../assets/pallet-warehouse-mock/tertiary/cate-122396003.png'
import iconC1688_201208902 from '../assets/pallet-warehouse-mock/tertiary/cate-201208902.png'
import iconC1688_201877207 from '../assets/pallet-warehouse-mock/tertiary/cate-201877207.png'
import iconC1688_201367402 from '../assets/pallet-warehouse-mock/tertiary/cate-201367402.png'
import iconC1688_10258 from '../assets/pallet-warehouse-mock/tertiary/cate-10258.png'
import iconC1688_1033261 from '../assets/pallet-warehouse-mock/tertiary/cate-1033261.png'
import iconC1688_10252 from '../assets/pallet-warehouse-mock/tertiary/cate-10252.png'
import iconC1688_124810009 from '../assets/pallet-warehouse-mock/tertiary/cate-124810009.png'
import iconC1688_1036495 from '../assets/pallet-warehouse-mock/tertiary/cate-1036495.png'
import iconC1688_1033259 from '../assets/pallet-warehouse-mock/tertiary/cate-1033259.png'
import iconC1688_124736032 from '../assets/pallet-warehouse-mock/tertiary/cate-124736032.png'
import iconC1688_10255 from '../assets/pallet-warehouse-mock/tertiary/cate-10255.png'
import iconC1688_201771102 from '../assets/pallet-warehouse-mock/tertiary/cate-201771102.png'
import iconC1688_201775101 from '../assets/pallet-warehouse-mock/tertiary/cate-201775101.png'
import iconC1688_124734050 from '../assets/pallet-warehouse-mock/tertiary/cate-124734050.png'
import iconC1688_1033258 from '../assets/pallet-warehouse-mock/tertiary/cate-1033258.png'
import iconC1688_201877505 from '../assets/pallet-warehouse-mock/tertiary/cate-201877505.png'
import iconC1688_201769103 from '../assets/pallet-warehouse-mock/tertiary/cate-201769103.png'
import iconC1688_1037142 from '../assets/pallet-warehouse-mock/tertiary/cate-1037142.png'
import iconC1688_124734047 from '../assets/pallet-warehouse-mock/tertiary/cate-124734047.png'
import iconC1688_201902901 from '../assets/pallet-warehouse-mock/tertiary/cate-201902901.png'
import iconC1688_1033263 from '../assets/pallet-warehouse-mock/tertiary/cate-1033263.png'
import iconC1688_201769802 from '../assets/pallet-warehouse-mock/tertiary/cate-201769802.png'
import iconC1688_1033288 from '../assets/pallet-warehouse-mock/tertiary/cate-1033288.png'
import iconC1688_201335003 from '../assets/pallet-warehouse-mock/tertiary/cate-201335003.png'
import iconC1688_1033290 from '../assets/pallet-warehouse-mock/tertiary/cate-1033290.png'
import iconC1688_124742037 from '../assets/pallet-warehouse-mock/tertiary/cate-124742037.png'
import iconC1688_201204104 from '../assets/pallet-warehouse-mock/tertiary/cate-201204104.png'
import iconC1688_1046694 from '../assets/pallet-warehouse-mock/tertiary/cate-1046694.png'
import iconC1688_201891801 from '../assets/pallet-warehouse-mock/tertiary/cate-201891801.png'
import iconC1688_121504002 from '../assets/pallet-warehouse-mock/tertiary/cate-121504002.png'
import iconC1688_1046695 from '../assets/pallet-warehouse-mock/tertiary/cate-1046695.png'
import iconC1688_121490007 from '../assets/pallet-warehouse-mock/tertiary/cate-121490007.png'
import iconC1688_201895701 from '../assets/pallet-warehouse-mock/tertiary/cate-201895701.png'
import iconC1688_124270010 from '../assets/pallet-warehouse-mock/tertiary/cate-124270010.png'
import iconC1688_124592001 from '../assets/pallet-warehouse-mock/tertiary/cate-124592001.png'
import iconC1688_1046696 from '../assets/pallet-warehouse-mock/tertiary/cate-1046696.png'
import iconC1688_121494005 from '../assets/pallet-warehouse-mock/tertiary/cate-121494005.png'
import iconC1688_124590001 from '../assets/pallet-warehouse-mock/tertiary/cate-124590001.png'
import iconC1688_121486005 from '../assets/pallet-warehouse-mock/tertiary/cate-121486005.png'
import iconC1688_201896802 from '../assets/pallet-warehouse-mock/tertiary/cate-201896802.png'
import iconC1688_1038217 from '../assets/pallet-warehouse-mock/tertiary/cate-1038217.png'
import iconC1688_1033249 from '../assets/pallet-warehouse-mock/tertiary/cate-1033249.png'
import iconC1688_1037153 from '../assets/pallet-warehouse-mock/tertiary/cate-1037153.png'
import iconC1688_1033256 from '../assets/pallet-warehouse-mock/tertiary/cate-1033256.png'
import iconC1688_10248 from '../assets/pallet-warehouse-mock/tertiary/cate-10248.png'
import iconC1688_1040820 from '../assets/pallet-warehouse-mock/tertiary/cate-1040820.png'
import iconC1688_10244 from '../assets/pallet-warehouse-mock/tertiary/cate-10244.png'
import iconC1688_709 from '../assets/pallet-warehouse-mock/tertiary/cate-709.png'
import iconC1688_10245 from '../assets/pallet-warehouse-mock/tertiary/cate-10245.png'
import iconC1688_10246 from '../assets/pallet-warehouse-mock/tertiary/cate-10246.png'
import iconC1688_1033247 from '../assets/pallet-warehouse-mock/tertiary/cate-1033247.png'
import iconC1688_124740030 from '../assets/pallet-warehouse-mock/tertiary/cate-124740030.png'
import iconC1688_1033257 from '../assets/pallet-warehouse-mock/tertiary/cate-1033257.png'
import iconC1688_10249 from '../assets/pallet-warehouse-mock/tertiary/cate-10249.png'
import iconC1688_1033246 from '../assets/pallet-warehouse-mock/tertiary/cate-1033246.png'
import iconC1688_723 from '../assets/pallet-warehouse-mock/tertiary/cate-723.png'
import iconC1688_1033253 from '../assets/pallet-warehouse-mock/tertiary/cate-1033253.png'
import iconC1688_1037194 from '../assets/pallet-warehouse-mock/tertiary/cate-1037194.png'
import iconC1688_1033254 from '../assets/pallet-warehouse-mock/tertiary/cate-1033254.png'
import iconC1688_10243 from '../assets/pallet-warehouse-mock/tertiary/cate-10243.png'
import iconC1688_1041274 from '../assets/pallet-warehouse-mock/tertiary/cate-1041274.png'
import iconC1688_1033282 from '../assets/pallet-warehouse-mock/tertiary/cate-1033282.png'
import iconC1688_1033279 from '../assets/pallet-warehouse-mock/tertiary/cate-1033279.png'
import iconC1688_1037156 from '../assets/pallet-warehouse-mock/tertiary/cate-1037156.png'
import iconC1688_1033278 from '../assets/pallet-warehouse-mock/tertiary/cate-1033278.png'
import iconC1688_1033270 from '../assets/pallet-warehouse-mock/tertiary/cate-1033270.png'
import iconC1688_1033283 from '../assets/pallet-warehouse-mock/tertiary/cate-1033283.png'
import iconC1688_123648001 from '../assets/pallet-warehouse-mock/tertiary/cate-123648001.png'
import iconC1688_1033276 from '../assets/pallet-warehouse-mock/tertiary/cate-1033276.png'
import iconC1688_1033272 from '../assets/pallet-warehouse-mock/tertiary/cate-1033272.png'
import iconC1688_124734048 from '../assets/pallet-warehouse-mock/tertiary/cate-124734048.png'
import iconC1688_1033269 from '../assets/pallet-warehouse-mock/tertiary/cate-1033269.png'
import iconC1688_1037155 from '../assets/pallet-warehouse-mock/tertiary/cate-1037155.png'
import iconC1688_124740033 from '../assets/pallet-warehouse-mock/tertiary/cate-124740033.png'
import iconC1688_1033271 from '../assets/pallet-warehouse-mock/tertiary/cate-1033271.png'
import iconC1688_124734046 from '../assets/pallet-warehouse-mock/tertiary/cate-124734046.png'
import iconC1688_1033281 from '../assets/pallet-warehouse-mock/tertiary/cate-1033281.png'
import iconC1688_124736054 from '../assets/pallet-warehouse-mock/tertiary/cate-124736054.png'
import iconC1688_124740036 from '../assets/pallet-warehouse-mock/tertiary/cate-124740036.png'
import iconC1688_124736053 from '../assets/pallet-warehouse-mock/tertiary/cate-124736053.png'
import iconC1688_10254 from '../assets/pallet-warehouse-mock/tertiary/cate-10254.png'
import iconC1688_1037141 from '../assets/pallet-warehouse-mock/tertiary/cate-1037141.png'
import iconC1688_124742034 from '../assets/pallet-warehouse-mock/tertiary/cate-124742034.png'
import iconC1688_124736052 from '../assets/pallet-warehouse-mock/tertiary/cate-124736052.png'
import iconC1688_1037152 from '../assets/pallet-warehouse-mock/tertiary/cate-1037152.png'
import iconC1688_124810008 from '../assets/pallet-warehouse-mock/tertiary/cate-124810008.png'
import iconC1688_1033274 from '../assets/pallet-warehouse-mock/tertiary/cate-1033274.png'
import iconC1688_719 from '../assets/pallet-warehouse-mock/tertiary/cate-719.png'
import iconC1688_1044131 from '../assets/pallet-warehouse-mock/tertiary/cate-1044131.png'
import iconC1688_1033991 from '../assets/pallet-warehouse-mock/tertiary/cate-1033991.png'
import iconC1688_1044137 from '../assets/pallet-warehouse-mock/tertiary/cate-1044137.png'
import iconC1688_1031742 from '../assets/pallet-warehouse-mock/tertiary/cate-1031742.png'
import iconC1688_1044132 from '../assets/pallet-warehouse-mock/tertiary/cate-1044132.png'
import iconC1688_1044133 from '../assets/pallet-warehouse-mock/tertiary/cate-1044133.png'
import iconC1688_1044134 from '../assets/pallet-warehouse-mock/tertiary/cate-1044134.png'
import iconC1688_1038748 from '../assets/pallet-warehouse-mock/tertiary/cate-1038748.png'
import iconC1688_1046689 from '../assets/pallet-warehouse-mock/tertiary/cate-1046689.png'
import iconC1688_121928005 from '../assets/pallet-warehouse-mock/tertiary/cate-121928005.png'
import iconC1688_1046691 from '../assets/pallet-warehouse-mock/tertiary/cate-1046691.png'
import iconC1688_122388007 from '../assets/pallet-warehouse-mock/tertiary/cate-122388007.png'
import iconC1688_1046692 from '../assets/pallet-warehouse-mock/tertiary/cate-1046692.png'
import iconC1688_122356004 from '../assets/pallet-warehouse-mock/tertiary/cate-122356004.png'
import iconC1688_122390008 from '../assets/pallet-warehouse-mock/tertiary/cate-122390008.png'
import iconC1688_50906 from '../assets/pallet-warehouse-mock/tertiary/cate-50906.png'
import iconC1688_50903 from '../assets/pallet-warehouse-mock/tertiary/cate-50903.png'
import iconC1688_1033984 from '../assets/pallet-warehouse-mock/tertiary/cate-1033984.png'
import iconC1688_201809201 from '../assets/pallet-warehouse-mock/tertiary/cate-201809201.png'
import iconC1688_1042047 from '../assets/pallet-warehouse-mock/tertiary/cate-1042047.png'
import iconC1688_10242 from '../assets/pallet-warehouse-mock/tertiary/cate-10242.png'
import iconC1688_702 from '../assets/pallet-warehouse-mock/tertiary/cate-702.png'
import iconC1688_1037158 from '../assets/pallet-warehouse-mock/tertiary/cate-1037158.png'
import iconC1688_701 from '../assets/pallet-warehouse-mock/tertiary/cate-701.png'
import iconC1688_124736031 from '../assets/pallet-warehouse-mock/tertiary/cate-124736031.png'
import iconC1688_124744031 from '../assets/pallet-warehouse-mock/tertiary/cate-124744031.png'
import iconC1688_703 from '../assets/pallet-warehouse-mock/tertiary/cate-703.png'
import iconC1688_124734037 from '../assets/pallet-warehouse-mock/tertiary/cate-124734037.png'
import iconC1688_124744044 from '../assets/pallet-warehouse-mock/tertiary/cate-124744044.png'
import iconC1688_124742035 from '../assets/pallet-warehouse-mock/tertiary/cate-124742035.png'
import iconC1688_10256 from '../assets/pallet-warehouse-mock/tertiary/cate-10256.png'
import iconC1688_1037159 from '../assets/pallet-warehouse-mock/tertiary/cate-1037159.png'
import iconC1688_1037193 from '../assets/pallet-warehouse-mock/tertiary/cate-1037193.png'
import iconC1688_124734045 from '../assets/pallet-warehouse-mock/tertiary/cate-124734045.png'
import iconC1688_1042209 from '../assets/pallet-warehouse-mock/tertiary/cate-1042209.png'
import iconC1688_1037150 from '../assets/pallet-warehouse-mock/tertiary/cate-1037150.png'
import iconC1688_1037147 from '../assets/pallet-warehouse-mock/tertiary/cate-1037147.png'
import iconC1688_1036496 from '../assets/pallet-warehouse-mock/tertiary/cate-1036496.png'
import iconC1688_1037151 from '../assets/pallet-warehouse-mock/tertiary/cate-1037151.png'
import iconC1688_1037149 from '../assets/pallet-warehouse-mock/tertiary/cate-1037149.png'
import iconC1688_124736055 from '../assets/pallet-warehouse-mock/tertiary/cate-124736055.png'
import iconC1688_1033289 from '../assets/pallet-warehouse-mock/tertiary/cate-1033289.png'
import iconC1688_1037148 from '../assets/pallet-warehouse-mock/tertiary/cate-1037148.png'
import iconC1688_201629264 from '../assets/pallet-warehouse-mock/tertiary/cate-201629264.png'
import iconC1688_201626851 from '../assets/pallet-warehouse-mock/tertiary/cate-201626851.png'
import iconC1688_201632450 from '../assets/pallet-warehouse-mock/tertiary/cate-201632450.png'
import iconC1688_202054803 from '../assets/pallet-warehouse-mock/tertiary/cate-202054803.png'
import iconC1688_202051902 from '../assets/pallet-warehouse-mock/tertiary/cate-202051902.png'
import iconC1688_202054202 from '../assets/pallet-warehouse-mock/tertiary/cate-202054202.png'
import iconC1688_202055803 from '../assets/pallet-warehouse-mock/tertiary/cate-202055803.png'
import iconC1688_202058801 from '../assets/pallet-warehouse-mock/tertiary/cate-202058801.png'
import iconC1688_10270 from '../assets/pallet-warehouse-mock/tertiary/cate-10270.png'
import iconC1688_1033238 from '../assets/pallet-warehouse-mock/tertiary/cate-1033238.png'
import iconC1688_1031729 from '../assets/pallet-warehouse-mock/tertiary/cate-1031729.png'
import iconC1688_1046965 from '../assets/pallet-warehouse-mock/tertiary/cate-1046965.png'
import iconC1688_1031735 from '../assets/pallet-warehouse-mock/tertiary/cate-1031735.png'
import iconC1688_1046964 from '../assets/pallet-warehouse-mock/tertiary/cate-1046964.png'
import iconC1688_1031734 from '../assets/pallet-warehouse-mock/tertiary/cate-1031734.png'
import iconC1688_121192037 from '../assets/pallet-warehouse-mock/tertiary/cate-121192037.png'
import iconC1688_127880014 from '../assets/pallet-warehouse-mock/tertiary/cate-127880014.png'
import iconC1688_1047274 from '../assets/pallet-warehouse-mock/tertiary/cate-1047274.png'
import iconC1688_201395201 from '../assets/pallet-warehouse-mock/tertiary/cate-201395201.png'
import iconC1688_122176001 from '../assets/pallet-warehouse-mock/tertiary/cate-122176001.png'
import iconC1688_122374004 from '../assets/pallet-warehouse-mock/tertiary/cate-122374004.png'
import iconC1688_201358947 from '../assets/pallet-warehouse-mock/tertiary/cate-201358947.png'
import iconC1688_201301608 from '../assets/pallet-warehouse-mock/tertiary/cate-201301608.png'
import iconC1688_122374003 from '../assets/pallet-warehouse-mock/tertiary/cate-122374003.png'
import iconC1688_124272008 from '../assets/pallet-warehouse-mock/tertiary/cate-124272008.png'
import iconC1688_122486001 from '../assets/pallet-warehouse-mock/tertiary/cate-122486001.png'
import iconC1688_10143 from '../assets/pallet-warehouse-mock/tertiary/cate-10143.png'
import iconC1688_201304132 from '../assets/pallet-warehouse-mock/tertiary/cate-201304132.png'
import iconC1688_201308825 from '../assets/pallet-warehouse-mock/tertiary/cate-201308825.png'
import iconC1688_122154002 from '../assets/pallet-warehouse-mock/tertiary/cate-122154002.png'
import iconC1688_122172001 from '../assets/pallet-warehouse-mock/tertiary/cate-122172001.png'
import iconC1688_10140 from '../assets/pallet-warehouse-mock/tertiary/cate-10140.png'
import iconC1688_1044183 from '../assets/pallet-warehouse-mock/tertiary/cate-1044183.png'
import iconC1688_127880013 from '../assets/pallet-warehouse-mock/tertiary/cate-127880013.png'
import iconC1688_407 from '../assets/pallet-warehouse-mock/tertiary/cate-407.png'
import iconC1688_127870015 from '../assets/pallet-warehouse-mock/tertiary/cate-127870015.png'
import iconC1688_125300001 from '../assets/pallet-warehouse-mock/tertiary/cate-125300001.png'
import iconC1688_122206003 from '../assets/pallet-warehouse-mock/tertiary/cate-122206003.png'
import iconC1688_1031731 from '../assets/pallet-warehouse-mock/tertiary/cate-1031731.png'
import iconC1688_122202003 from '../assets/pallet-warehouse-mock/tertiary/cate-122202003.png'
import iconC1688_10135 from '../assets/pallet-warehouse-mock/tertiary/cate-10135.png'
import iconC1688_1031730 from '../assets/pallet-warehouse-mock/tertiary/cate-1031730.png'
import iconC1688_1031732 from '../assets/pallet-warehouse-mock/tertiary/cate-1031732.png'
import iconC1688_10137 from '../assets/pallet-warehouse-mock/tertiary/cate-10137.png'
import iconC1688_122234002 from '../assets/pallet-warehouse-mock/tertiary/cate-122234002.png'
import iconC1688_122232002 from '../assets/pallet-warehouse-mock/tertiary/cate-122232002.png'
import iconC1688_122218003 from '../assets/pallet-warehouse-mock/tertiary/cate-122218003.png'
import iconC1688_127866023 from '../assets/pallet-warehouse-mock/tertiary/cate-127866023.png'
import iconC1688_122220003 from '../assets/pallet-warehouse-mock/tertiary/cate-122220003.png'
import iconC1688_122238002 from '../assets/pallet-warehouse-mock/tertiary/cate-122238002.png'
import iconC1688_10136 from '../assets/pallet-warehouse-mock/tertiary/cate-10136.png'
import iconC1688_122210004 from '../assets/pallet-warehouse-mock/tertiary/cate-122210004.png'
import iconC1688_122242001 from '../assets/pallet-warehouse-mock/tertiary/cate-122242001.png'
import iconC1688_122224003 from '../assets/pallet-warehouse-mock/tertiary/cate-122224003.png'
import iconC1688_10134 from '../assets/pallet-warehouse-mock/tertiary/cate-10134.png'
import iconC1688_122236001 from '../assets/pallet-warehouse-mock/tertiary/cate-122236001.png'
import iconC1688_122210003 from '../assets/pallet-warehouse-mock/tertiary/cate-122210003.png'
import iconC1688_122234001 from '../assets/pallet-warehouse-mock/tertiary/cate-122234001.png'
import iconC1688_122982006 from '../assets/pallet-warehouse-mock/tertiary/cate-122982006.png'
import iconC1688_122206004 from '../assets/pallet-warehouse-mock/tertiary/cate-122206004.png'
import iconC1688_122382005 from '../assets/pallet-warehouse-mock/tertiary/cate-122382005.png'
import iconC1688_122986005 from '../assets/pallet-warehouse-mock/tertiary/cate-122986005.png'
import iconC1688_122982007 from '../assets/pallet-warehouse-mock/tertiary/cate-122982007.png'
import iconC1688_1043473 from '../assets/pallet-warehouse-mock/tertiary/cate-1043473.png'
import iconC1688_127872013 from '../assets/pallet-warehouse-mock/tertiary/cate-127872013.png'
import iconC1688_127902020 from '../assets/pallet-warehouse-mock/tertiary/cate-127902020.png'
import iconC1688_121190023 from '../assets/pallet-warehouse-mock/tertiary/cate-121190023.png'
import iconC1688_122212002 from '../assets/pallet-warehouse-mock/tertiary/cate-122212002.png'
import iconC1688_122216005 from '../assets/pallet-warehouse-mock/tertiary/cate-122216005.png'
import iconC1688_1043542 from '../assets/pallet-warehouse-mock/tertiary/cate-1043542.png'
import iconC1688_10142 from '../assets/pallet-warehouse-mock/tertiary/cate-10142.png'
import iconC1688_127866022 from '../assets/pallet-warehouse-mock/tertiary/cate-127866022.png'
import iconC1688_127880015 from '../assets/pallet-warehouse-mock/tertiary/cate-127880015.png'
import iconC1688_124262010 from '../assets/pallet-warehouse-mock/tertiary/cate-124262010.png'
import iconC1688_201308409 from '../assets/pallet-warehouse-mock/tertiary/cate-201308409.png'
import iconC1688_124262011 from '../assets/pallet-warehouse-mock/tertiary/cate-124262011.png'
import iconC1688_201306405 from '../assets/pallet-warehouse-mock/tertiary/cate-201306405.png'
import iconC1688_127900014 from '../assets/pallet-warehouse-mock/tertiary/cate-127900014.png'
import iconC1688_127912019 from '../assets/pallet-warehouse-mock/tertiary/cate-127912019.png'
import iconC1688_124270009 from '../assets/pallet-warehouse-mock/tertiary/cate-124270009.png'
import iconC1688_122406004 from '../assets/pallet-warehouse-mock/tertiary/cate-122406004.png'
import iconC1688_201301206 from '../assets/pallet-warehouse-mock/tertiary/cate-201301206.png'
import iconC1688_201235906 from '../assets/pallet-warehouse-mock/tertiary/cate-201235906.png'
import iconC1688_124270008 from '../assets/pallet-warehouse-mock/tertiary/cate-124270008.png'
import iconC1688_201311301 from '../assets/pallet-warehouse-mock/tertiary/cate-201311301.png'
import iconC1688_122332003 from '../assets/pallet-warehouse-mock/tertiary/cate-122332003.png'
import iconC1688_10133 from '../assets/pallet-warehouse-mock/tertiary/cate-10133.png'
import iconC1688_122246003 from '../assets/pallet-warehouse-mock/tertiary/cate-122246003.png'
import iconC1688_127872012 from '../assets/pallet-warehouse-mock/tertiary/cate-127872012.png'
import iconC1688_127868023 from '../assets/pallet-warehouse-mock/tertiary/cate-127868023.png'
import iconC1688_122194004 from '../assets/pallet-warehouse-mock/tertiary/cate-122194004.png'
import iconC1688_122240002 from '../assets/pallet-warehouse-mock/tertiary/cate-122240002.png'
import iconC1688_122250001 from '../assets/pallet-warehouse-mock/tertiary/cate-122250001.png'
import iconC1688_122252001 from '../assets/pallet-warehouse-mock/tertiary/cate-122252001.png'
import iconC1688_127870017 from '../assets/pallet-warehouse-mock/tertiary/cate-127870017.png'
import iconC1688_127884011 from '../assets/pallet-warehouse-mock/tertiary/cate-127884011.png'
import iconC1688_122246001 from '../assets/pallet-warehouse-mock/tertiary/cate-122246001.png'
import iconC1688_1038129 from '../assets/pallet-warehouse-mock/tertiary/cate-1038129.png'
import iconC1688_124734005 from '../assets/pallet-warehouse-mock/tertiary/cate-124734005.png'
import iconC1688_201309205 from '../assets/pallet-warehouse-mock/tertiary/cate-201309205.png'
import iconC1688_201309404 from '../assets/pallet-warehouse-mock/tertiary/cate-201309404.png'
import iconC1688_127886021 from '../assets/pallet-warehouse-mock/tertiary/cate-127886021.png'
import iconC1688_127902018 from '../assets/pallet-warehouse-mock/tertiary/cate-127902018.png'
import iconC1688_127914016 from '../assets/pallet-warehouse-mock/tertiary/cate-127914016.png'
import iconC1688_122256001 from '../assets/pallet-warehouse-mock/tertiary/cate-122256001.png'
import iconC1688_122220005 from '../assets/pallet-warehouse-mock/tertiary/cate-122220005.png'
import iconC1688_1043477 from '../assets/pallet-warehouse-mock/tertiary/cate-1043477.png'
import iconC1688_122228005 from '../assets/pallet-warehouse-mock/tertiary/cate-122228005.png'
import iconC1688_1043475 from '../assets/pallet-warehouse-mock/tertiary/cate-1043475.png'
import iconC1688_122214005 from '../assets/pallet-warehouse-mock/tertiary/cate-122214005.png'
import iconC1688_1043476 from '../assets/pallet-warehouse-mock/tertiary/cate-1043476.png'
import iconC1688_124736012 from '../assets/pallet-warehouse-mock/tertiary/cate-124736012.png'
import iconC1688_122214004 from '../assets/pallet-warehouse-mock/tertiary/cate-122214004.png'
import iconC1688_127924021 from '../assets/pallet-warehouse-mock/tertiary/cate-127924021.png'
import iconC1688_127884013 from '../assets/pallet-warehouse-mock/tertiary/cate-127884013.png'
import iconC1688_1031953 from '../assets/pallet-warehouse-mock/tertiary/cate-1031953.png'
import iconC1688_1031950 from '../assets/pallet-warehouse-mock/tertiary/cate-1031950.png'
import iconC1688_1747 from '../assets/pallet-warehouse-mock/tertiary/cate-1747.png'
import iconC1688_1035623 from '../assets/pallet-warehouse-mock/tertiary/cate-1035623.png'
import iconC1688_124284001 from '../assets/pallet-warehouse-mock/tertiary/cate-124284001.png'
import iconC1688_124280002 from '../assets/pallet-warehouse-mock/tertiary/cate-124280002.png'
import iconC1688_124278002 from '../assets/pallet-warehouse-mock/tertiary/cate-124278002.png'
import iconC1688_124280003 from '../assets/pallet-warehouse-mock/tertiary/cate-124280003.png'
import iconC1688_124284002 from '../assets/pallet-warehouse-mock/tertiary/cate-124284002.png'
import iconC1688_121314001 from '../assets/pallet-warehouse-mock/tertiary/cate-121314001.png'
import iconC1688_122352005 from '../assets/pallet-warehouse-mock/tertiary/cate-122352005.png'
import iconC1688_122496001 from '../assets/pallet-warehouse-mock/tertiary/cate-122496001.png'
import iconC1688_127882015 from '../assets/pallet-warehouse-mock/tertiary/cate-127882015.png'
import iconC1688_1037894 from '../assets/pallet-warehouse-mock/tertiary/cate-1037894.png'
import iconC1688_1037292 from '../assets/pallet-warehouse-mock/tertiary/cate-1037292.png'
import iconC1688_1037293 from '../assets/pallet-warehouse-mock/tertiary/cate-1037293.png'
import iconC1688_1037294 from '../assets/pallet-warehouse-mock/tertiary/cate-1037294.png'
import iconC1688_1037291 from '../assets/pallet-warehouse-mock/tertiary/cate-1037291.png'
import iconC1688_127902019 from '../assets/pallet-warehouse-mock/tertiary/cate-127902019.png'
import iconC1688_1043474 from '../assets/pallet-warehouse-mock/tertiary/cate-1043474.png'
import iconC1688_1047282 from '../assets/pallet-warehouse-mock/tertiary/cate-1047282.png'
import iconC1688_127884012 from '../assets/pallet-warehouse-mock/tertiary/cate-127884012.png'
import iconC1688_127924020 from '../assets/pallet-warehouse-mock/tertiary/cate-127924020.png'
import iconC1688_121190021 from '../assets/pallet-warehouse-mock/tertiary/cate-121190021.png'
import iconC1688_122224006 from '../assets/pallet-warehouse-mock/tertiary/cate-122224006.png'
import iconC1688_121186016 from '../assets/pallet-warehouse-mock/tertiary/cate-121186016.png'
import iconC1688_122200004 from '../assets/pallet-warehouse-mock/tertiary/cate-122200004.png'
import iconC1688_121188019 from '../assets/pallet-warehouse-mock/tertiary/cate-121188019.png'
import iconC1688_121190024 from '../assets/pallet-warehouse-mock/tertiary/cate-121190024.png'
import iconC1688_121190022 from '../assets/pallet-warehouse-mock/tertiary/cate-121190022.png'
import iconC1688_121188021 from '../assets/pallet-warehouse-mock/tertiary/cate-121188021.png'
import iconC1688_121186017 from '../assets/pallet-warehouse-mock/tertiary/cate-121186017.png'
import iconC1688_121188020 from '../assets/pallet-warehouse-mock/tertiary/cate-121188020.png'
import iconC1688_121190028 from '../assets/pallet-warehouse-mock/tertiary/cate-121190028.png'
import iconC1688_122442001 from '../assets/pallet-warehouse-mock/tertiary/cate-122442001.png'
import iconC1688_122436002 from '../assets/pallet-warehouse-mock/tertiary/cate-122436002.png'
import iconC1688_122406003 from '../assets/pallet-warehouse-mock/tertiary/cate-122406003.png'
import iconC1688_201306505 from '../assets/pallet-warehouse-mock/tertiary/cate-201306505.png'
import iconC1688_122228003 from '../assets/pallet-warehouse-mock/tertiary/cate-122228003.png'
import iconC1688_122254001 from '../assets/pallet-warehouse-mock/tertiary/cate-122254001.png'
import iconC1688_122224005 from '../assets/pallet-warehouse-mock/tertiary/cate-122224005.png'
import iconC1688_122410002 from '../assets/pallet-warehouse-mock/tertiary/cate-122410002.png'
import iconC1688_10307 from '../assets/pallet-warehouse-mock/tertiary/cate-10307.png'
import iconC1688_122390005 from '../assets/pallet-warehouse-mock/tertiary/cate-122390005.png'
import iconC1688_122310008 from '../assets/pallet-warehouse-mock/tertiary/cate-122310008.png'
import iconC1688_201155004 from '../assets/pallet-warehouse-mock/tertiary/cate-201155004.png'
import iconC1688_201153906 from '../assets/pallet-warehouse-mock/tertiary/cate-201153906.png'
import iconC1688_122258001 from '../assets/pallet-warehouse-mock/tertiary/cate-122258001.png'
import iconC1688_201309519 from '../assets/pallet-warehouse-mock/tertiary/cate-201309519.png'
import iconC1688_201222112 from '../assets/pallet-warehouse-mock/tertiary/cate-201222112.png'
import iconC1688_201304610 from '../assets/pallet-warehouse-mock/tertiary/cate-201304610.png'
import iconC1688_201231203 from '../assets/pallet-warehouse-mock/tertiary/cate-201231203.png'
import iconC1688_201220812 from '../assets/pallet-warehouse-mock/tertiary/cate-201220812.png'
import iconC1688_201307313 from '../assets/pallet-warehouse-mock/tertiary/cate-201307313.png'
import iconC1688_122320007 from '../assets/pallet-warehouse-mock/tertiary/cate-122320007.png'
import iconC1688_127876018 from '../assets/pallet-warehouse-mock/tertiary/cate-127876018.png'
import iconC1688_127868020 from '../assets/pallet-warehouse-mock/tertiary/cate-127868020.png'
import iconC1688_201304115 from '../assets/pallet-warehouse-mock/tertiary/cate-201304115.png'
import iconC1688_1031728 from '../assets/pallet-warehouse-mock/tertiary/cate-1031728.png'
import iconC1688_123090001 from '../assets/pallet-warehouse-mock/tertiary/cate-123090001.png'
import iconC1688_122238001 from '../assets/pallet-warehouse-mock/tertiary/cate-122238001.png'
import iconC1688_122216004 from '../assets/pallet-warehouse-mock/tertiary/cate-122216004.png'
import iconC1688_122192002 from '../assets/pallet-warehouse-mock/tertiary/cate-122192002.png'
import iconC1688_122238003 from '../assets/pallet-warehouse-mock/tertiary/cate-122238003.png'
import iconC1688_122238004 from '../assets/pallet-warehouse-mock/tertiary/cate-122238004.png'
import iconC1688_1031727 from '../assets/pallet-warehouse-mock/tertiary/cate-1031727.png'
import iconC1688_201306707 from '../assets/pallet-warehouse-mock/tertiary/cate-201306707.png'
import iconC1688_122324006 from '../assets/pallet-warehouse-mock/tertiary/cate-122324006.png'
import iconC1688_127868021 from '../assets/pallet-warehouse-mock/tertiary/cate-127868021.png'
import iconC1688_122198002 from '../assets/pallet-warehouse-mock/tertiary/cate-122198002.png'
import iconC1688_122192003 from '../assets/pallet-warehouse-mock/tertiary/cate-122192003.png'
import iconC1688_122192004 from '../assets/pallet-warehouse-mock/tertiary/cate-122192004.png'
import iconC1688_122234004 from '../assets/pallet-warehouse-mock/tertiary/cate-122234004.png'
import iconC1688_121190026 from '../assets/pallet-warehouse-mock/tertiary/cate-121190026.png'
import iconC1688_121186019 from '../assets/pallet-warehouse-mock/tertiary/cate-121186019.png'
import iconC1688_121186020 from '../assets/pallet-warehouse-mock/tertiary/cate-121186020.png'
import iconC1688_121190027 from '../assets/pallet-warehouse-mock/tertiary/cate-121190027.png'
import iconC1688_121188024 from '../assets/pallet-warehouse-mock/tertiary/cate-121188024.png'
import iconC1688_121188023 from '../assets/pallet-warehouse-mock/tertiary/cate-121188023.png'
import iconC1688_122232004 from '../assets/pallet-warehouse-mock/tertiary/cate-122232004.png'
import iconC1688_121192036 from '../assets/pallet-warehouse-mock/tertiary/cate-121192036.png'
import iconC1688_121186021 from '../assets/pallet-warehouse-mock/tertiary/cate-121186021.png'
import iconC1688_122460001 from '../assets/pallet-warehouse-mock/tertiary/cate-122460001.png'
import iconC1688_122306009 from '../assets/pallet-warehouse-mock/tertiary/cate-122306009.png'
import iconC1688_122196003 from '../assets/pallet-warehouse-mock/tertiary/cate-122196003.png'
import iconC1688_122200003 from '../assets/pallet-warehouse-mock/tertiary/cate-122200003.png'
import iconC1688_122228004 from '../assets/pallet-warehouse-mock/tertiary/cate-122228004.png'
import iconC1688_122218005 from '../assets/pallet-warehouse-mock/tertiary/cate-122218005.png'
import iconC1688_122228006 from '../assets/pallet-warehouse-mock/tertiary/cate-122228006.png'
import iconC1688_121186018 from '../assets/pallet-warehouse-mock/tertiary/cate-121186018.png'
import iconC1688_121188022 from '../assets/pallet-warehouse-mock/tertiary/cate-121188022.png'
import iconC1688_121190025 from '../assets/pallet-warehouse-mock/tertiary/cate-121190025.png'
import iconC1688_122216002 from '../assets/pallet-warehouse-mock/tertiary/cate-122216002.png'
import iconC1688_122220002 from '../assets/pallet-warehouse-mock/tertiary/cate-122220002.png'
import iconC1688_121192035 from '../assets/pallet-warehouse-mock/tertiary/cate-121192035.png'
import iconC1688_127142003 from '../assets/pallet-warehouse-mock/tertiary/cate-127142003.png'
import iconC1688_127186001 from '../assets/pallet-warehouse-mock/tertiary/cate-127186001.png'
import iconC1688_10138 from '../assets/pallet-warehouse-mock/tertiary/cate-10138.png'
import iconC1688_127160002 from '../assets/pallet-warehouse-mock/tertiary/cate-127160002.png'
import iconC1688_122254002 from '../assets/pallet-warehouse-mock/tertiary/cate-122254002.png'
import iconC1688_127146002 from '../assets/pallet-warehouse-mock/tertiary/cate-127146002.png'
import iconC1688_290315 from '../assets/pallet-warehouse-mock/tertiary/cate-290315.png'
import iconC1688_201554511 from '../assets/pallet-warehouse-mock/tertiary/cate-201554511.png'
import iconC1688_201580619 from '../assets/pallet-warehouse-mock/tertiary/cate-201580619.png'
import iconC1688_201548714 from '../assets/pallet-warehouse-mock/tertiary/cate-201548714.png'
import iconC1688_201960405 from '../assets/pallet-warehouse-mock/tertiary/cate-201960405.png'
import iconC1688_201972802 from '../assets/pallet-warehouse-mock/tertiary/cate-201972802.png'
import iconC1688_125730001 from '../assets/pallet-warehouse-mock/tertiary/cate-125730001.png'
import iconC1688_201967404 from '../assets/pallet-warehouse-mock/tertiary/cate-201967404.png'
import iconC1688_201549914 from '../assets/pallet-warehouse-mock/tertiary/cate-201549914.png'
import iconC1688_201960406 from '../assets/pallet-warehouse-mock/tertiary/cate-201960406.png'
import iconC1688_201349001 from '../assets/pallet-warehouse-mock/tertiary/cate-201349001.png'
import iconC1688_124020001 from '../assets/pallet-warehouse-mock/tertiary/cate-124020001.png'
import iconC1688_125748006 from '../assets/pallet-warehouse-mock/tertiary/cate-125748006.png'
import iconC1688_124676002 from '../assets/pallet-warehouse-mock/tertiary/cate-124676002.png'
import iconC1688_124734004 from '../assets/pallet-warehouse-mock/tertiary/cate-124734004.png'
import iconC1688_124022001 from '../assets/pallet-warehouse-mock/tertiary/cate-124022001.png'
import iconC1688_126506003 from '../assets/pallet-warehouse-mock/tertiary/cate-126506003.png'
import iconC1688_126450003 from '../assets/pallet-warehouse-mock/tertiary/cate-126450003.png'
import iconC1688_201976403 from '../assets/pallet-warehouse-mock/tertiary/cate-201976403.png'
import iconC1688_201555914 from '../assets/pallet-warehouse-mock/tertiary/cate-201555914.png'
import iconC1688_201996001 from '../assets/pallet-warehouse-mock/tertiary/cate-201996001.png'
import iconC1688_122220001 from '../assets/pallet-warehouse-mock/tertiary/cate-122220001.png'
import iconC1688_125742001 from '../assets/pallet-warehouse-mock/tertiary/cate-125742001.png'
import iconC1688_125740001 from '../assets/pallet-warehouse-mock/tertiary/cate-125740001.png'
import iconC1688_125728002 from '../assets/pallet-warehouse-mock/tertiary/cate-125728002.png'
import iconC1688_122216001 from '../assets/pallet-warehouse-mock/tertiary/cate-122216001.png'
import iconC1688_10282 from '../assets/pallet-warehouse-mock/tertiary/cate-10282.png'
import iconC1688_121900001 from '../assets/pallet-warehouse-mock/tertiary/cate-121900001.png'
import iconC1688_1048305 from '../assets/pallet-warehouse-mock/tertiary/cate-1048305.png'
import iconC1688_121904001 from '../assets/pallet-warehouse-mock/tertiary/cate-121904001.png'
import iconC1688_121870002 from '../assets/pallet-warehouse-mock/tertiary/cate-121870002.png'
import iconC1688_124514002 from '../assets/pallet-warehouse-mock/tertiary/cate-124514002.png'
import iconC1688_1048309 from '../assets/pallet-warehouse-mock/tertiary/cate-1048309.png'
import iconC1688_121902001 from '../assets/pallet-warehouse-mock/tertiary/cate-121902001.png'
import iconC1688_122206002 from '../assets/pallet-warehouse-mock/tertiary/cate-122206002.png'
import iconC1688_1031751 from '../assets/pallet-warehouse-mock/tertiary/cate-1031751.png'
import iconC1688_126398002 from '../assets/pallet-warehouse-mock/tertiary/cate-126398002.png'
import iconC1688_127324003 from '../assets/pallet-warehouse-mock/tertiary/cate-127324003.png'
import iconC1688_127296004 from '../assets/pallet-warehouse-mock/tertiary/cate-127296004.png'
import iconC1688_10284 from '../assets/pallet-warehouse-mock/tertiary/cate-10284.png'
import iconC1688_201170620 from '../assets/pallet-warehouse-mock/tertiary/cate-201170620.png'
import iconC1688_201152918 from '../assets/pallet-warehouse-mock/tertiary/cate-201152918.png'
import iconC1688_201170918 from '../assets/pallet-warehouse-mock/tertiary/cate-201170918.png'
import iconC1688_201153801 from '../assets/pallet-warehouse-mock/tertiary/cate-201153801.png'
import iconC1688_201150903 from '../assets/pallet-warehouse-mock/tertiary/cate-201150903.png'
import iconC1688_201148203 from '../assets/pallet-warehouse-mock/tertiary/cate-201148203.png'
import iconC1688_201153103 from '../assets/pallet-warehouse-mock/tertiary/cate-201153103.png'
import iconC1688_201149803 from '../assets/pallet-warehouse-mock/tertiary/cate-201149803.png'
import iconC1688_201160201 from '../assets/pallet-warehouse-mock/tertiary/cate-201160201.png'
import iconC1688_201153901 from '../assets/pallet-warehouse-mock/tertiary/cate-201153901.png'
import iconC1688_201152303 from '../assets/pallet-warehouse-mock/tertiary/cate-201152303.png'
import iconC1688_201153701 from '../assets/pallet-warehouse-mock/tertiary/cate-201153701.png'
import iconC1688_127492003 from '../assets/pallet-warehouse-mock/tertiary/cate-127492003.png'
import iconC1688_124746002 from '../assets/pallet-warehouse-mock/tertiary/cate-124746002.png'
import iconC1688_124744007 from '../assets/pallet-warehouse-mock/tertiary/cate-124744007.png'
import iconC1688_121660001 from '../assets/pallet-warehouse-mock/tertiary/cate-121660001.png'
import iconC1688_124744008 from '../assets/pallet-warehouse-mock/tertiary/cate-124744008.png'
import iconC1688_1037361 from '../assets/pallet-warehouse-mock/tertiary/cate-1037361.png'
import iconC1688_124736007 from '../assets/pallet-warehouse-mock/tertiary/cate-124736007.png'
import iconC1688_124744006 from '../assets/pallet-warehouse-mock/tertiary/cate-124744006.png'
import iconC1688_10283 from '../assets/pallet-warehouse-mock/tertiary/cate-10283.png'
import iconC1688_1045062 from '../assets/pallet-warehouse-mock/tertiary/cate-1045062.png'
import iconC1688_1037379 from '../assets/pallet-warehouse-mock/tertiary/cate-1037379.png'
import iconC1688_122232001 from '../assets/pallet-warehouse-mock/tertiary/cate-122232001.png'
import iconC1688_1031750 from '../assets/pallet-warehouse-mock/tertiary/cate-1031750.png'
import iconC1688_201560009 from '../assets/pallet-warehouse-mock/tertiary/cate-201560009.png'
import iconC1688_201553108 from '../assets/pallet-warehouse-mock/tertiary/cate-201553108.png'
import iconC1688_126128003 from '../assets/pallet-warehouse-mock/tertiary/cate-126128003.png'
import iconC1688_1033086 from '../assets/pallet-warehouse-mock/tertiary/cate-1033086.png'
import iconC1688_126150001 from '../assets/pallet-warehouse-mock/tertiary/cate-126150001.png'
import iconC1688_201550111 from '../assets/pallet-warehouse-mock/tertiary/cate-201550111.png'
import iconC1688_201555613 from '../assets/pallet-warehouse-mock/tertiary/cate-201555613.png'
import iconC1688_127426006 from '../assets/pallet-warehouse-mock/tertiary/cate-127426006.png'
import iconC1688_1031747 from '../assets/pallet-warehouse-mock/tertiary/cate-1031747.png'
import iconC1688_126454007 from '../assets/pallet-warehouse-mock/tertiary/cate-126454007.png'
import iconC1688_201396201 from '../assets/pallet-warehouse-mock/tertiary/cate-201396201.png'
import iconC1688_127404010 from '../assets/pallet-warehouse-mock/tertiary/cate-127404010.png'
import iconC1688_127406011 from '../assets/pallet-warehouse-mock/tertiary/cate-127406011.png'
import iconC1688_201349101 from '../assets/pallet-warehouse-mock/tertiary/cate-201349101.png'
import iconC1688_126444002 from '../assets/pallet-warehouse-mock/tertiary/cate-126444002.png'
import iconC1688_122218002 from '../assets/pallet-warehouse-mock/tertiary/cate-122218002.png'
import iconC1688_1036596 from '../assets/pallet-warehouse-mock/tertiary/cate-1036596.png'
import iconC1688_127402009 from '../assets/pallet-warehouse-mock/tertiary/cate-127402009.png'
import iconC1688_201556710 from '../assets/pallet-warehouse-mock/tertiary/cate-201556710.png'
import iconC1688_127416009 from '../assets/pallet-warehouse-mock/tertiary/cate-127416009.png'
import iconC1688_127432007 from '../assets/pallet-warehouse-mock/tertiary/cate-127432007.png'
import iconC1688_127420019 from '../assets/pallet-warehouse-mock/tertiary/cate-127420019.png'
import iconC1688_127428004 from '../assets/pallet-warehouse-mock/tertiary/cate-127428004.png'
import iconC1688_201549108 from '../assets/pallet-warehouse-mock/tertiary/cate-201549108.png'
import iconC1688_127422011 from '../assets/pallet-warehouse-mock/tertiary/cate-127422011.png'
import iconC1688_1037352 from '../assets/pallet-warehouse-mock/tertiary/cate-1037352.png'
import iconC1688_201562009 from '../assets/pallet-warehouse-mock/tertiary/cate-201562009.png'
import iconC1688_201558112 from '../assets/pallet-warehouse-mock/tertiary/cate-201558112.png'
import iconC1688_1043801 from '../assets/pallet-warehouse-mock/tertiary/cate-1043801.png'
import iconC1688_1037365 from '../assets/pallet-warehouse-mock/tertiary/cate-1037365.png'
import iconC1688_201304404 from '../assets/pallet-warehouse-mock/tertiary/cate-201304404.png'
import iconC1688_1037344 from '../assets/pallet-warehouse-mock/tertiary/cate-1037344.png'
import iconC1688_1037354 from '../assets/pallet-warehouse-mock/tertiary/cate-1037354.png'
import iconC1688_122398006 from '../assets/pallet-warehouse-mock/tertiary/cate-122398006.png'
import iconC1688_122522005 from '../assets/pallet-warehouse-mock/tertiary/cate-122522005.png'
import iconC1688_1032777 from '../assets/pallet-warehouse-mock/tertiary/cate-1032777.png'
import iconC1688_122306011 from '../assets/pallet-warehouse-mock/tertiary/cate-122306011.png'
import iconC1688_1042593 from '../assets/pallet-warehouse-mock/tertiary/cate-1042593.png'
import iconC1688_1032775 from '../assets/pallet-warehouse-mock/tertiary/cate-1032775.png'
import iconC1688_1032773 from '../assets/pallet-warehouse-mock/tertiary/cate-1032773.png'
import iconC1688_201253202 from '../assets/pallet-warehouse-mock/tertiary/cate-201253202.png'
import iconC1688_122340004 from '../assets/pallet-warehouse-mock/tertiary/cate-122340004.png'
import iconC1688_122710001 from '../assets/pallet-warehouse-mock/tertiary/cate-122710001.png'
import iconC1688_124806002 from '../assets/pallet-warehouse-mock/tertiary/cate-124806002.png'
import iconC1688_1032774 from '../assets/pallet-warehouse-mock/tertiary/cate-1032774.png'
import iconC1688_201610202 from '../assets/pallet-warehouse-mock/tertiary/cate-201610202.png'
import iconC1688_201455626 from '../assets/pallet-warehouse-mock/tertiary/cate-201455626.png'
import iconC1688_122410005 from '../assets/pallet-warehouse-mock/tertiary/cate-122410005.png'
import iconC1688_201164201 from '../assets/pallet-warehouse-mock/tertiary/cate-201164201.png'
import iconC1688_122314007 from '../assets/pallet-warehouse-mock/tertiary/cate-122314007.png'
import iconC1688_201746102 from '../assets/pallet-warehouse-mock/tertiary/cate-201746102.png'
import iconC1688_126562004 from '../assets/pallet-warehouse-mock/tertiary/cate-126562004.png'
import iconC1688_122772001 from '../assets/pallet-warehouse-mock/tertiary/cate-122772001.png'
import iconC1688_124806001 from '../assets/pallet-warehouse-mock/tertiary/cate-124806001.png'
import iconC1688_201346006 from '../assets/pallet-warehouse-mock/tertiary/cate-201346006.png'
import iconC1688_202155229 from '../assets/pallet-warehouse-mock/tertiary/cate-202155229.png'
import iconC1688_10317 from '../assets/pallet-warehouse-mock/tertiary/cate-10317.png'
import iconC1688_122216007 from '../assets/pallet-warehouse-mock/tertiary/cate-122216007.png'
import iconC1688_122264003 from '../assets/pallet-warehouse-mock/tertiary/cate-122264003.png'
import iconC1688_1036619 from '../assets/pallet-warehouse-mock/tertiary/cate-1036619.png'
import iconC1688_122702002 from '../assets/pallet-warehouse-mock/tertiary/cate-122702002.png'
import iconC1688_122220009 from '../assets/pallet-warehouse-mock/tertiary/cate-122220009.png'
import iconC1688_201306321 from '../assets/pallet-warehouse-mock/tertiary/cate-201306321.png'
import iconC1688_122282004 from '../assets/pallet-warehouse-mock/tertiary/cate-122282004.png'
import iconC1688_201308501 from '../assets/pallet-warehouse-mock/tertiary/cate-201308501.png'
import iconC1688_126564002 from '../assets/pallet-warehouse-mock/tertiary/cate-126564002.png'
import iconC1688_201309304 from '../assets/pallet-warehouse-mock/tertiary/cate-201309304.png'
import iconC1688_122192009 from '../assets/pallet-warehouse-mock/tertiary/cate-122192009.png'
import iconC1688_123662003 from '../assets/pallet-warehouse-mock/tertiary/cate-123662003.png'
import iconC1688_122706001 from '../assets/pallet-warehouse-mock/tertiary/cate-122706001.png'
import iconC1688_201335522 from '../assets/pallet-warehouse-mock/tertiary/cate-201335522.png'
import iconC1688_123858005 from '../assets/pallet-warehouse-mock/tertiary/cate-123858005.png'
import iconC1688_201306002 from '../assets/pallet-warehouse-mock/tertiary/cate-201306002.png'
import iconC1688_1047065 from '../assets/pallet-warehouse-mock/tertiary/cate-1047065.png'
import iconC1688_1034771 from '../assets/pallet-warehouse-mock/tertiary/cate-1034771.png'
import iconC1688_1043096 from '../assets/pallet-warehouse-mock/tertiary/cate-1043096.png'
import iconC1688_122774001 from '../assets/pallet-warehouse-mock/tertiary/cate-122774001.png'
import iconC1688_1034776 from '../assets/pallet-warehouse-mock/tertiary/cate-1034776.png'
import iconC1688_1047068 from '../assets/pallet-warehouse-mock/tertiary/cate-1047068.png'
import iconC1688_201338918 from '../assets/pallet-warehouse-mock/tertiary/cate-201338918.png'
import iconC1688_1034768 from '../assets/pallet-warehouse-mock/tertiary/cate-1034768.png'
import iconC1688_1047070 from '../assets/pallet-warehouse-mock/tertiary/cate-1047070.png'
import iconC1688_201330605 from '../assets/pallet-warehouse-mock/tertiary/cate-201330605.png'
import iconC1688_1047066 from '../assets/pallet-warehouse-mock/tertiary/cate-1047066.png'
import iconC1688_1034773 from '../assets/pallet-warehouse-mock/tertiary/cate-1034773.png'
import iconC1688_1034772 from '../assets/pallet-warehouse-mock/tertiary/cate-1034772.png'
import iconC1688_122204003 from '../assets/pallet-warehouse-mock/tertiary/cate-122204003.png'
import iconC1688_122706002 from '../assets/pallet-warehouse-mock/tertiary/cate-122706002.png'
import iconC1688_1046967 from '../assets/pallet-warehouse-mock/tertiary/cate-1046967.png'
import iconC1688_1046966 from '../assets/pallet-warehouse-mock/tertiary/cate-1046966.png'
import iconC1688_1043503 from '../assets/pallet-warehouse-mock/tertiary/cate-1043503.png'
import iconC1688_122198008 from '../assets/pallet-warehouse-mock/tertiary/cate-122198008.png'
import iconC1688_1043156 from '../assets/pallet-warehouse-mock/tertiary/cate-1043156.png'
import iconC1688_122282002 from '../assets/pallet-warehouse-mock/tertiary/cate-122282002.png'
import iconC1688_122276003 from '../assets/pallet-warehouse-mock/tertiary/cate-122276003.png'
import iconC1688_1034760 from '../assets/pallet-warehouse-mock/tertiary/cate-1034760.png'
import iconC1688_122962009 from '../assets/pallet-warehouse-mock/tertiary/cate-122962009.png'
import iconC1688_1036814 from '../assets/pallet-warehouse-mock/tertiary/cate-1036814.png'
import iconC1688_1043798 from '../assets/pallet-warehouse-mock/tertiary/cate-1043798.png'
import iconC1688_1046970 from '../assets/pallet-warehouse-mock/tertiary/cate-1046970.png'
import iconC1688_122284001 from '../assets/pallet-warehouse-mock/tertiary/cate-122284001.png'
import iconC1688_123650005 from '../assets/pallet-warehouse-mock/tertiary/cate-123650005.png'
import iconC1688_201354741 from '../assets/pallet-warehouse-mock/tertiary/cate-201354741.png'
import iconC1688_1034756 from '../assets/pallet-warehouse-mock/tertiary/cate-1034756.png'
import iconC1688_201899901 from '../assets/pallet-warehouse-mock/tertiary/cate-201899901.png'
import iconC1688_201350044 from '../assets/pallet-warehouse-mock/tertiary/cate-201350044.png'
import iconC1688_122376005 from '../assets/pallet-warehouse-mock/tertiary/cate-122376005.png'
import iconC1688_122390007 from '../assets/pallet-warehouse-mock/tertiary/cate-122390007.png'
import iconC1688_122310011 from '../assets/pallet-warehouse-mock/tertiary/cate-122310011.png'
import iconC1688_1043508 from '../assets/pallet-warehouse-mock/tertiary/cate-1043508.png'
import iconC1688_122374006 from '../assets/pallet-warehouse-mock/tertiary/cate-122374006.png'
import iconC1688_122354012 from '../assets/pallet-warehouse-mock/tertiary/cate-122354012.png'
import iconC1688_122400002 from '../assets/pallet-warehouse-mock/tertiary/cate-122400002.png'
import iconC1688_122348006 from '../assets/pallet-warehouse-mock/tertiary/cate-122348006.png'
import iconC1688_201304626 from '../assets/pallet-warehouse-mock/tertiary/cate-201304626.png'
import iconC1688_122372008 from '../assets/pallet-warehouse-mock/tertiary/cate-122372008.png'
import iconC1688_122310010 from '../assets/pallet-warehouse-mock/tertiary/cate-122310010.png'
import iconC1688_122310012 from '../assets/pallet-warehouse-mock/tertiary/cate-122310012.png'
import iconC1688_202149247 from '../assets/pallet-warehouse-mock/tertiary/cate-202149247.png'
import iconC1688_1034758 from '../assets/pallet-warehouse-mock/tertiary/cate-1034758.png'
import iconC1688_1043070 from '../assets/pallet-warehouse-mock/tertiary/cate-1043070.png'
import iconC1688_202060607 from '../assets/pallet-warehouse-mock/tertiary/cate-202060607.png'
import iconC1688_122204004 from '../assets/pallet-warehouse-mock/tertiary/cate-122204004.png'
import iconC1688_1034769 from '../assets/pallet-warehouse-mock/tertiary/cate-1034769.png'
import iconC1688_201357251 from '../assets/pallet-warehouse-mock/tertiary/cate-201357251.png'
import iconC1688_201307309 from '../assets/pallet-warehouse-mock/tertiary/cate-201307309.png'
import iconC1688_1046969 from '../assets/pallet-warehouse-mock/tertiary/cate-1046969.png'
import iconC1688_201307110 from '../assets/pallet-warehouse-mock/tertiary/cate-201307110.png'
import iconC1688_201302015 from '../assets/pallet-warehouse-mock/tertiary/cate-201302015.png'
import iconC1688_201307111 from '../assets/pallet-warehouse-mock/tertiary/cate-201307111.png'
import iconC1688_201360239 from '../assets/pallet-warehouse-mock/tertiary/cate-201360239.png'
import iconC1688_201351666 from '../assets/pallet-warehouse-mock/tertiary/cate-201351666.png'
import iconC1688_1034565 from '../assets/pallet-warehouse-mock/tertiary/cate-1034565.png'
import iconC1688_201347805 from '../assets/pallet-warehouse-mock/tertiary/cate-201347805.png'
import iconC1688_201307005 from '../assets/pallet-warehouse-mock/tertiary/cate-201307005.png'
import iconC1688_201329921 from '../assets/pallet-warehouse-mock/tertiary/cate-201329921.png'
import iconC1688_201308806 from '../assets/pallet-warehouse-mock/tertiary/cate-201308806.png'
import iconC1688_201310107 from '../assets/pallet-warehouse-mock/tertiary/cate-201310107.png'
import iconC1688_126136006 from '../assets/pallet-warehouse-mock/tertiary/cate-126136006.png'
import iconC1688_1032776 from '../assets/pallet-warehouse-mock/tertiary/cate-1032776.png'
import iconC1688_122604001 from '../assets/pallet-warehouse-mock/tertiary/cate-122604001.png'
import iconC1688_122040002 from '../assets/pallet-warehouse-mock/tertiary/cate-122040002.png'
import iconC1688_122282001 from '../assets/pallet-warehouse-mock/tertiary/cate-122282001.png'
import iconC1688_201267900 from '../assets/pallet-warehouse-mock/tertiary/cate-201267900.png'
import iconC1688_201301403 from '../assets/pallet-warehouse-mock/tertiary/cate-201301403.png'
import iconC1688_201352146 from '../assets/pallet-warehouse-mock/tertiary/cate-201352146.png'
import iconC1688_122372009 from '../assets/pallet-warehouse-mock/tertiary/cate-122372009.png'
import iconC1688_123936006 from '../assets/pallet-warehouse-mock/tertiary/cate-123936006.png'
import iconC1688_123866002 from '../assets/pallet-warehouse-mock/tertiary/cate-123866002.png'
import iconC1688_122350006 from '../assets/pallet-warehouse-mock/tertiary/cate-122350006.png'
import iconC1688_122980004 from '../assets/pallet-warehouse-mock/tertiary/cate-122980004.png'
import iconC1688_201354740 from '../assets/pallet-warehouse-mock/tertiary/cate-201354740.png'
import iconC1688_201358347 from '../assets/pallet-warehouse-mock/tertiary/cate-201358347.png'
import iconC1688_123862003 from '../assets/pallet-warehouse-mock/tertiary/cate-123862003.png'
import iconC1688_122210007 from '../assets/pallet-warehouse-mock/tertiary/cate-122210007.png'
import iconC1688_122242006 from '../assets/pallet-warehouse-mock/tertiary/cate-122242006.png'
import iconC1688_201231605 from '../assets/pallet-warehouse-mock/tertiary/cate-201231605.png'
import iconC1688_122200010 from '../assets/pallet-warehouse-mock/tertiary/cate-122200010.png'
import iconC1688_122202006 from '../assets/pallet-warehouse-mock/tertiary/cate-122202006.png'
import iconC1688_122222006 from '../assets/pallet-warehouse-mock/tertiary/cate-122222006.png'
import iconC1688_122278003 from '../assets/pallet-warehouse-mock/tertiary/cate-122278003.png'
import iconC1688_201725606 from '../assets/pallet-warehouse-mock/tertiary/cate-201725606.png'
import iconC1688_201747801 from '../assets/pallet-warehouse-mock/tertiary/cate-201747801.png'
import iconC1688_201238704 from '../assets/pallet-warehouse-mock/tertiary/cate-201238704.png'
import iconC1688_122220008 from '../assets/pallet-warehouse-mock/tertiary/cate-122220008.png'
import iconC1688_201304725 from '../assets/pallet-warehouse-mock/tertiary/cate-201304725.png'
import iconC1688_122982008 from '../assets/pallet-warehouse-mock/tertiary/cate-122982008.png'
import iconC1688_201312203 from '../assets/pallet-warehouse-mock/tertiary/cate-201312203.png'
import iconC1688_201748102 from '../assets/pallet-warehouse-mock/tertiary/cate-201748102.png'
import iconC1688_122208007 from '../assets/pallet-warehouse-mock/tertiary/cate-122208007.png'
import iconC1688_122258005 from '../assets/pallet-warehouse-mock/tertiary/cate-122258005.png'
import iconC1688_201774901 from '../assets/pallet-warehouse-mock/tertiary/cate-201774901.png'
import iconC1688_122192008 from '../assets/pallet-warehouse-mock/tertiary/cate-122192008.png'
import iconC1688_122286002 from '../assets/pallet-warehouse-mock/tertiary/cate-122286002.png'
import iconC1688_122282003 from '../assets/pallet-warehouse-mock/tertiary/cate-122282003.png'
import iconC1688_122276004 from '../assets/pallet-warehouse-mock/tertiary/cate-122276004.png'
import iconC1688_122258008 from '../assets/pallet-warehouse-mock/tertiary/cate-122258008.png'
import iconC1688_122254006 from '../assets/pallet-warehouse-mock/tertiary/cate-122254006.png'
import iconC1688_122248005 from '../assets/pallet-warehouse-mock/tertiary/cate-122248005.png'
import iconC1688_122212005 from '../assets/pallet-warehouse-mock/tertiary/cate-122212005.png'
import iconC1688_201301126 from '../assets/pallet-warehouse-mock/tertiary/cate-201301126.png'
import iconC1688_201633251 from '../assets/pallet-warehouse-mock/tertiary/cate-201633251.png'
import iconC1688_201734304 from '../assets/pallet-warehouse-mock/tertiary/cate-201734304.png'
import iconC1688_201774501 from '../assets/pallet-warehouse-mock/tertiary/cate-201774501.png'
import iconC1688_201747701 from '../assets/pallet-warehouse-mock/tertiary/cate-201747701.png'
import iconC1688_201734305 from '../assets/pallet-warehouse-mock/tertiary/cate-201734305.png'
import iconC1688_201734104 from '../assets/pallet-warehouse-mock/tertiary/cate-201734104.png'
import iconC1688_201771303 from '../assets/pallet-warehouse-mock/tertiary/cate-201771303.png'
import iconC1688_201770802 from '../assets/pallet-warehouse-mock/tertiary/cate-201770802.png'
import iconC1688_201733005 from '../assets/pallet-warehouse-mock/tertiary/cate-201733005.png'
import iconC1688_122258006 from '../assets/pallet-warehouse-mock/tertiary/cate-122258006.png'
import iconC1688_122268005 from '../assets/pallet-warehouse-mock/tertiary/cate-122268005.png'
import iconC1688_122262004 from '../assets/pallet-warehouse-mock/tertiary/cate-122262004.png'
import iconC1688_122222007 from '../assets/pallet-warehouse-mock/tertiary/cate-122222007.png'
import iconC1688_122212004 from '../assets/pallet-warehouse-mock/tertiary/cate-122212004.png'
import iconC1688_122278004 from '../assets/pallet-warehouse-mock/tertiary/cate-122278004.png'
import iconC1688_122236003 from '../assets/pallet-warehouse-mock/tertiary/cate-122236003.png'
import iconC1688_201308319 from '../assets/pallet-warehouse-mock/tertiary/cate-201308319.png'
import iconC1688_122272002 from '../assets/pallet-warehouse-mock/tertiary/cate-122272002.png'
import iconC1688_122218013 from '../assets/pallet-warehouse-mock/tertiary/cate-122218013.png'
import iconC1688_201314003 from '../assets/pallet-warehouse-mock/tertiary/cate-201314003.png'
import iconC1688_122988008 from '../assets/pallet-warehouse-mock/tertiary/cate-122988008.png'
import iconC1688_122214009 from '../assets/pallet-warehouse-mock/tertiary/cate-122214009.png'
import iconC1688_201348201 from '../assets/pallet-warehouse-mock/tertiary/cate-201348201.png'
import iconC1688_201305102 from '../assets/pallet-warehouse-mock/tertiary/cate-201305102.png'
import iconC1688_201353148 from '../assets/pallet-warehouse-mock/tertiary/cate-201353148.png'
import iconC1688_201301915 from '../assets/pallet-warehouse-mock/tertiary/cate-201301915.png'
import iconC1688_201747601 from '../assets/pallet-warehouse-mock/tertiary/cate-201747601.png'
import iconC1688_125066012 from '../assets/pallet-warehouse-mock/tertiary/cate-125066012.png'
import iconC1688_125086010 from '../assets/pallet-warehouse-mock/tertiary/cate-125086010.png'
import iconC1688_201303036 from '../assets/pallet-warehouse-mock/tertiary/cate-201303036.png'
import iconC1688_125064009 from '../assets/pallet-warehouse-mock/tertiary/cate-125064009.png'
import iconC1688_125086009 from '../assets/pallet-warehouse-mock/tertiary/cate-125086009.png'
import iconC1688_201337117 from '../assets/pallet-warehouse-mock/tertiary/cate-201337117.png'
import iconC1688_1043947 from '../assets/pallet-warehouse-mock/tertiary/cate-1043947.png'
import iconC1688_201346721 from '../assets/pallet-warehouse-mock/tertiary/cate-201346721.png'
import iconC1688_201730511 from '../assets/pallet-warehouse-mock/tertiary/cate-201730511.png'
import iconC1688_201690302 from '../assets/pallet-warehouse-mock/tertiary/cate-201690302.png'
import iconC1688_122992006 from '../assets/pallet-warehouse-mock/tertiary/cate-122992006.png'
import iconC1688_122260004 from '../assets/pallet-warehouse-mock/tertiary/cate-122260004.png'
import iconC1688_201774802 from '../assets/pallet-warehouse-mock/tertiary/cate-201774802.png'
import iconC1688_201631353 from '../assets/pallet-warehouse-mock/tertiary/cate-201631353.png'
import iconC1688_201693403 from '../assets/pallet-warehouse-mock/tertiary/cate-201693403.png'
import iconC1688_201620903 from '../assets/pallet-warehouse-mock/tertiary/cate-201620903.png'
import iconC1688_122270002 from '../assets/pallet-warehouse-mock/tertiary/cate-122270002.png'
import iconC1688_122234006 from '../assets/pallet-warehouse-mock/tertiary/cate-122234006.png'
import iconC1688_201548101 from '../assets/pallet-warehouse-mock/tertiary/cate-201548101.png'
import iconC1688_122280003 from '../assets/pallet-warehouse-mock/tertiary/cate-122280003.png'
import iconC1688_122262005 from '../assets/pallet-warehouse-mock/tertiary/cate-122262005.png'
import iconC1688_122258007 from '../assets/pallet-warehouse-mock/tertiary/cate-122258007.png'
import iconC1688_201730604 from '../assets/pallet-warehouse-mock/tertiary/cate-201730604.png'
import iconC1688_201732004 from '../assets/pallet-warehouse-mock/tertiary/cate-201732004.png'
import iconC1688_201303506 from '../assets/pallet-warehouse-mock/tertiary/cate-201303506.png'
import iconC1688_201339019 from '../assets/pallet-warehouse-mock/tertiary/cate-201339019.png'
import iconC1688_122210008 from '../assets/pallet-warehouse-mock/tertiary/cate-122210008.png'
import iconC1688_201332305 from '../assets/pallet-warehouse-mock/tertiary/cate-201332305.png'
import iconC1688_201304005 from '../assets/pallet-warehouse-mock/tertiary/cate-201304005.png'
import iconC1688_201309807 from '../assets/pallet-warehouse-mock/tertiary/cate-201309807.png'
import iconC1688_201308211 from '../assets/pallet-warehouse-mock/tertiary/cate-201308211.png'
import iconC1688_201309509 from '../assets/pallet-warehouse-mock/tertiary/cate-201309509.png'
import iconC1688_122248004 from '../assets/pallet-warehouse-mock/tertiary/cate-122248004.png'
import iconC1688_122286001 from '../assets/pallet-warehouse-mock/tertiary/cate-122286001.png'
import iconC1688_122240008 from '../assets/pallet-warehouse-mock/tertiary/cate-122240008.png'
import iconC1688_122280004 from '../assets/pallet-warehouse-mock/tertiary/cate-122280004.png'
import iconC1688_201306421 from '../assets/pallet-warehouse-mock/tertiary/cate-201306421.png'
import iconC1688_201355613 from '../assets/pallet-warehouse-mock/tertiary/cate-201355613.png'
import iconC1688_201351440 from '../assets/pallet-warehouse-mock/tertiary/cate-201351440.png'
import iconC1688_201353913 from '../assets/pallet-warehouse-mock/tertiary/cate-201353913.png'
import iconC1688_201353613 from '../assets/pallet-warehouse-mock/tertiary/cate-201353613.png'
import iconC1688_201355216 from '../assets/pallet-warehouse-mock/tertiary/cate-201355216.png'
import iconC1688_201895001 from '../assets/pallet-warehouse-mock/tertiary/cate-201895001.png'
import iconC1688_201353753 from '../assets/pallet-warehouse-mock/tertiary/cate-201353753.png'
import iconC1688_1043189 from '../assets/pallet-warehouse-mock/tertiary/cate-1043189.png'
import iconC1688_1043143 from '../assets/pallet-warehouse-mock/tertiary/cate-1043143.png'
import iconC1688_1043174 from '../assets/pallet-warehouse-mock/tertiary/cate-1043174.png'
import iconC1688_1043184 from '../assets/pallet-warehouse-mock/tertiary/cate-1043184.png'
import iconC1688_1043179 from '../assets/pallet-warehouse-mock/tertiary/cate-1043179.png'
import iconC1688_1043183 from '../assets/pallet-warehouse-mock/tertiary/cate-1043183.png'
import iconC1688_1043177 from '../assets/pallet-warehouse-mock/tertiary/cate-1043177.png'
import iconC1688_1043175 from '../assets/pallet-warehouse-mock/tertiary/cate-1043175.png'
import iconC1688_1043145 from '../assets/pallet-warehouse-mock/tertiary/cate-1043145.png'
import iconC1688_1043176 from '../assets/pallet-warehouse-mock/tertiary/cate-1043176.png'
import iconC1688_202021301 from '../assets/pallet-warehouse-mock/tertiary/cate-202021301.png'
import iconC1688_1043181 from '../assets/pallet-warehouse-mock/tertiary/cate-1043181.png'
import iconC1688_1043178 from '../assets/pallet-warehouse-mock/tertiary/cate-1043178.png'
import iconC1688_1043188 from '../assets/pallet-warehouse-mock/tertiary/cate-1043188.png'
import iconC1688_201310003 from '../assets/pallet-warehouse-mock/tertiary/cate-201310003.png'
import iconC1688_201270664 from '../assets/pallet-warehouse-mock/tertiary/cate-201270664.png'
import iconC1688_201333422 from '../assets/pallet-warehouse-mock/tertiary/cate-201333422.png'
import iconC1688_1043144 from '../assets/pallet-warehouse-mock/tertiary/cate-1043144.png'
import iconC1688_201836002 from '../assets/pallet-warehouse-mock/tertiary/cate-201836002.png'
import iconC1688_201310903 from '../assets/pallet-warehouse-mock/tertiary/cate-201310903.png'
import iconC1688_1043185 from '../assets/pallet-warehouse-mock/tertiary/cate-1043185.png'
import iconC1688_201331624 from '../assets/pallet-warehouse-mock/tertiary/cate-201331624.png'
import iconC1688_126578002 from '../assets/pallet-warehouse-mock/tertiary/cate-126578002.png'
import iconC1688_201306711 from '../assets/pallet-warehouse-mock/tertiary/cate-201306711.png'
import iconC1688_201345519 from '../assets/pallet-warehouse-mock/tertiary/cate-201345519.png'
import iconC1688_202169801 from '../assets/pallet-warehouse-mock/tertiary/cate-202169801.png'
import iconC1688_201307407 from '../assets/pallet-warehouse-mock/tertiary/cate-201307407.png'
import iconC1688_201331227 from '../assets/pallet-warehouse-mock/tertiary/cate-201331227.png'
import iconC1688_202150726 from '../assets/pallet-warehouse-mock/tertiary/cate-202150726.png'
import iconC1688_1048041 from '../assets/pallet-warehouse-mock/tertiary/cate-1048041.png'
import iconC1688_202146929 from '../assets/pallet-warehouse-mock/tertiary/cate-202146929.png'
import iconC1688_1043166 from '../assets/pallet-warehouse-mock/tertiary/cate-1043166.png'
import iconC1688_1043170 from '../assets/pallet-warehouse-mock/tertiary/cate-1043170.png'
import iconC1688_1043163 from '../assets/pallet-warehouse-mock/tertiary/cate-1043163.png'
import iconC1688_1043167 from '../assets/pallet-warehouse-mock/tertiary/cate-1043167.png'
import iconC1688_1043169 from '../assets/pallet-warehouse-mock/tertiary/cate-1043169.png'
import iconC1688_1043168 from '../assets/pallet-warehouse-mock/tertiary/cate-1043168.png'
import iconC1688_124150002 from '../assets/pallet-warehouse-mock/tertiary/cate-124150002.png'
import iconC1688_201301310 from '../assets/pallet-warehouse-mock/tertiary/cate-201301310.png'
import iconC1688_1043164 from '../assets/pallet-warehouse-mock/tertiary/cate-1043164.png'
import iconC1688_124186007 from '../assets/pallet-warehouse-mock/tertiary/cate-124186007.png'
import iconC1688_1034781 from '../assets/pallet-warehouse-mock/tertiary/cate-1034781.png'
import iconC1688_126596001 from '../assets/pallet-warehouse-mock/tertiary/cate-126596001.png'
import iconC1688_1043165 from '../assets/pallet-warehouse-mock/tertiary/cate-1043165.png'
import iconC1688_124256002 from '../assets/pallet-warehouse-mock/tertiary/cate-124256002.png'
import iconC1688_202169901 from '../assets/pallet-warehouse-mock/tertiary/cate-202169901.png'
import iconC1688_1034763 from '../assets/pallet-warehouse-mock/tertiary/cate-1034763.png'
import iconC1688_1036807 from '../assets/pallet-warehouse-mock/tertiary/cate-1036807.png'
import iconC1688_1042655 from '../assets/pallet-warehouse-mock/tertiary/cate-1042655.png'
import iconC1688_1034766 from '../assets/pallet-warehouse-mock/tertiary/cate-1034766.png'
import iconC1688_1041750 from '../assets/pallet-warehouse-mock/tertiary/cate-1041750.png'
import iconC1688_1034762 from '../assets/pallet-warehouse-mock/tertiary/cate-1034762.png'
import iconC1688_1034761 from '../assets/pallet-warehouse-mock/tertiary/cate-1034761.png'
import iconC1688_122708002 from '../assets/pallet-warehouse-mock/tertiary/cate-122708002.png'
import iconC1688_1043436 from '../assets/pallet-warehouse-mock/tertiary/cate-1043436.png'
import iconC1688_1043435 from '../assets/pallet-warehouse-mock/tertiary/cate-1043435.png'
import iconC1688_201355849 from '../assets/pallet-warehouse-mock/tertiary/cate-201355849.png'
import iconC1688_201829522 from '../assets/pallet-warehouse-mock/tertiary/cate-201829522.png'
import iconC1688_1034755 from '../assets/pallet-warehouse-mock/tertiary/cate-1034755.png'
import iconC1688_1043434 from '../assets/pallet-warehouse-mock/tertiary/cate-1043434.png'
import iconC1688_201310409 from '../assets/pallet-warehouse-mock/tertiary/cate-201310409.png'
import iconC1688_201309108 from '../assets/pallet-warehouse-mock/tertiary/cate-201309108.png'
import iconC1688_201360455 from '../assets/pallet-warehouse-mock/tertiary/cate-201360455.png'
import iconC1688_201355051 from '../assets/pallet-warehouse-mock/tertiary/cate-201355051.png'
import iconC1688_201336914 from '../assets/pallet-warehouse-mock/tertiary/cate-201336914.png'
import iconC1688_1034785 from '../assets/pallet-warehouse-mock/tertiary/cate-1034785.png'
import iconC1688_1034784 from '../assets/pallet-warehouse-mock/tertiary/cate-1034784.png'
import iconC1688_1046942 from '../assets/pallet-warehouse-mock/tertiary/cate-1046942.png'
import iconC1688_1043093 from '../assets/pallet-warehouse-mock/tertiary/cate-1043093.png'
import iconC1688_1043095 from '../assets/pallet-warehouse-mock/tertiary/cate-1043095.png'
import iconC1688_202017001 from '../assets/pallet-warehouse-mock/tertiary/cate-202017001.png'
import iconC1688_1040898 from '../assets/pallet-warehouse-mock/tertiary/cate-1040898.png'
import iconC1688_201222619 from '../assets/pallet-warehouse-mock/tertiary/cate-201222619.png'
import iconC1688_1043094 from '../assets/pallet-warehouse-mock/tertiary/cate-1043094.png'
import iconC1688_1040900 from '../assets/pallet-warehouse-mock/tertiary/cate-1040900.png'
import iconC1688_201775001 from '../assets/pallet-warehouse-mock/tertiary/cate-201775001.png'
import iconC1688_1034778 from '../assets/pallet-warehouse-mock/tertiary/cate-1034778.png'
import iconC1688_202170001 from '../assets/pallet-warehouse-mock/tertiary/cate-202170001.png'
import iconC1688_201304512 from '../assets/pallet-warehouse-mock/tertiary/cate-201304512.png'
import iconC1688_1034782 from '../assets/pallet-warehouse-mock/tertiary/cate-1034782.png'
import iconC1688_1034779 from '../assets/pallet-warehouse-mock/tertiary/cate-1034779.png'
import iconC1688_1036812 from '../assets/pallet-warehouse-mock/tertiary/cate-1036812.png'
import iconC1688_1034780 from '../assets/pallet-warehouse-mock/tertiary/cate-1034780.png'
import iconC1688_202154722 from '../assets/pallet-warehouse-mock/tertiary/cate-202154722.png'
import iconC1688_201916905 from '../assets/pallet-warehouse-mock/tertiary/cate-201916905.png'
import iconC1688_1034765 from '../assets/pallet-warehouse-mock/tertiary/cate-1034765.png'
import iconC1688_201305009 from '../assets/pallet-warehouse-mock/tertiary/cate-201305009.png'
import iconC1688_201306109 from '../assets/pallet-warehouse-mock/tertiary/cate-201306109.png'
import iconC1688_201309107 from '../assets/pallet-warehouse-mock/tertiary/cate-201309107.png'
import iconC1688_82105 from '../assets/pallet-warehouse-mock/tertiary/cate-82105.png'
import iconC1688_201308508 from '../assets/pallet-warehouse-mock/tertiary/cate-201308508.png'
import iconC1688_201305309 from '../assets/pallet-warehouse-mock/tertiary/cate-201305309.png'
import iconC1688_201309513 from '../assets/pallet-warehouse-mock/tertiary/cate-201309513.png'
import iconC1688_201302810 from '../assets/pallet-warehouse-mock/tertiary/cate-201302810.png'
import iconC1688_202147330 from '../assets/pallet-warehouse-mock/tertiary/cate-202147330.png'
import iconC1688_1034783 from '../assets/pallet-warehouse-mock/tertiary/cate-1034783.png'
import iconC1688_201306608 from '../assets/pallet-warehouse-mock/tertiary/cate-201306608.png'
import iconC1688_1043504 from '../assets/pallet-warehouse-mock/tertiary/cate-1043504.png'
import iconC1688_201310505 from '../assets/pallet-warehouse-mock/tertiary/cate-201310505.png'
import iconC1688_201308311 from '../assets/pallet-warehouse-mock/tertiary/cate-201308311.png'
import iconC1688_1043433 from '../assets/pallet-warehouse-mock/tertiary/cate-1043433.png'
import iconC1688_201840008 from '../assets/pallet-warehouse-mock/tertiary/cate-201840008.png'
import iconC1688_201307708 from '../assets/pallet-warehouse-mock/tertiary/cate-201307708.png'
import iconC1688_202154130 from '../assets/pallet-warehouse-mock/tertiary/cate-202154130.png'
import iconC1688_201301111 from '../assets/pallet-warehouse-mock/tertiary/cate-201301111.png'
import iconC1688_1043499 from '../assets/pallet-warehouse-mock/tertiary/cate-1043499.png'
import iconC1688_1043500 from '../assets/pallet-warehouse-mock/tertiary/cate-1043500.png'
import iconC1688_201358949 from '../assets/pallet-warehouse-mock/tertiary/cate-201358949.png'
import iconC1688_201306409 from '../assets/pallet-warehouse-mock/tertiary/cate-201306409.png'
import iconC1688_201304511 from '../assets/pallet-warehouse-mock/tertiary/cate-201304511.png'
import iconC1688_201309210 from '../assets/pallet-warehouse-mock/tertiary/cate-201309210.png'
import iconC1688_1043502 from '../assets/pallet-warehouse-mock/tertiary/cate-1043502.png'
import iconC1688_121708002 from '../assets/pallet-warehouse-mock/tertiary/cate-121708002.png'
import iconC1688_201306811 from '../assets/pallet-warehouse-mock/tertiary/cate-201306811.png'
import iconC1688_201308904 from '../assets/pallet-warehouse-mock/tertiary/cate-201308904.png'
import iconC1688_201309708 from '../assets/pallet-warehouse-mock/tertiary/cate-201309708.png'
import iconC1688_1041576 from '../assets/pallet-warehouse-mock/tertiary/cate-1041576.png'
import iconC1688_201304311 from '../assets/pallet-warehouse-mock/tertiary/cate-201304311.png'
import iconC1688_123854001 from '../assets/pallet-warehouse-mock/tertiary/cate-123854001.png'
import iconC1688_124774001 from '../assets/pallet-warehouse-mock/tertiary/cate-124774001.png'
import iconC1688_123666002 from '../assets/pallet-warehouse-mock/tertiary/cate-123666002.png'
import iconC1688_201924302 from '../assets/pallet-warehouse-mock/tertiary/cate-201924302.png'
import iconC1688_201306907 from '../assets/pallet-warehouse-mock/tertiary/cate-201306907.png'
import iconC1688_123696002 from '../assets/pallet-warehouse-mock/tertiary/cate-123696002.png'
import iconC1688_201302408 from '../assets/pallet-warehouse-mock/tertiary/cate-201302408.png'
import iconC1688_123702001 from '../assets/pallet-warehouse-mock/tertiary/cate-123702001.png'
import iconC1688_123650004 from '../assets/pallet-warehouse-mock/tertiary/cate-123650004.png'
import iconC1688_123646004 from '../assets/pallet-warehouse-mock/tertiary/cate-123646004.png'
import iconC1688_201302512 from '../assets/pallet-warehouse-mock/tertiary/cate-201302512.png'
import iconC1688_123666003 from '../assets/pallet-warehouse-mock/tertiary/cate-123666003.png'
import iconC1688_202028601 from '../assets/pallet-warehouse-mock/tertiary/cate-202028601.png'
import iconC1688_201305210 from '../assets/pallet-warehouse-mock/tertiary/cate-201305210.png'
import iconC1688_202017902 from '../assets/pallet-warehouse-mock/tertiary/cate-202017902.png'
import iconC1688_202061506 from '../assets/pallet-warehouse-mock/tertiary/cate-202061506.png'
import iconC1688_202025201 from '../assets/pallet-warehouse-mock/tertiary/cate-202025201.png'
import iconC1688_202024902 from '../assets/pallet-warehouse-mock/tertiary/cate-202024902.png'
import iconC1688_122310013 from '../assets/pallet-warehouse-mock/tertiary/cate-122310013.png'
import iconC1688_121714001 from '../assets/pallet-warehouse-mock/tertiary/cate-121714001.png'
import iconC1688_1034770 from '../assets/pallet-warehouse-mock/tertiary/cate-1034770.png'
import iconC1688_121706001 from '../assets/pallet-warehouse-mock/tertiary/cate-121706001.png'
import iconC1688_121710001 from '../assets/pallet-warehouse-mock/tertiary/cate-121710001.png'
import iconC1688_121694002 from '../assets/pallet-warehouse-mock/tertiary/cate-121694002.png'
import iconC1688_122364006 from '../assets/pallet-warehouse-mock/tertiary/cate-122364006.png'
import iconC1688_121708001 from '../assets/pallet-warehouse-mock/tertiary/cate-121708001.png'
import iconC1688_121710002 from '../assets/pallet-warehouse-mock/tertiary/cate-121710002.png'
import iconC1688_121712001 from '../assets/pallet-warehouse-mock/tertiary/cate-121712001.png'
import iconC1688_1044067 from '../assets/pallet-warehouse-mock/tertiary/cate-1044067.png'
import iconC1688_201305507 from '../assets/pallet-warehouse-mock/tertiary/cate-201305507.png'
import iconC1688_125062022 from '../assets/pallet-warehouse-mock/tertiary/cate-125062022.png'
import iconC1688_125070014 from '../assets/pallet-warehouse-mock/tertiary/cate-125070014.png'
import iconC1688_201310022 from '../assets/pallet-warehouse-mock/tertiary/cate-201310022.png'
import iconC1688_201306522 from '../assets/pallet-warehouse-mock/tertiary/cate-201306522.png'
import iconC1688_201304821 from '../assets/pallet-warehouse-mock/tertiary/cate-201304821.png'
import iconC1688_201309831 from '../assets/pallet-warehouse-mock/tertiary/cate-201309831.png'
import iconC1688_201309512 from '../assets/pallet-warehouse-mock/tertiary/cate-201309512.png'
import iconC1688_124824007 from '../assets/pallet-warehouse-mock/tertiary/cate-124824007.png'
import iconC1688_201301632 from '../assets/pallet-warehouse-mock/tertiary/cate-201301632.png'
import iconC1688_201309020 from '../assets/pallet-warehouse-mock/tertiary/cate-201309020.png'
import iconC1688_201964701 from '../assets/pallet-warehouse-mock/tertiary/cate-201964701.png'
import iconC1688_201955803 from '../assets/pallet-warehouse-mock/tertiary/cate-201955803.png'
import iconC1688_202025403 from '../assets/pallet-warehouse-mock/tertiary/cate-202025403.png'
import iconC1688_201962902 from '../assets/pallet-warehouse-mock/tertiary/cate-201962902.png'
import iconC1688_201964601 from '../assets/pallet-warehouse-mock/tertiary/cate-201964601.png'
import iconC1688_202025801 from '../assets/pallet-warehouse-mock/tertiary/cate-202025801.png'
import iconC1688_202029101 from '../assets/pallet-warehouse-mock/tertiary/cate-202029101.png'
import iconC1688_202029401 from '../assets/pallet-warehouse-mock/tertiary/cate-202029401.png'
import iconC1688_202030901 from '../assets/pallet-warehouse-mock/tertiary/cate-202030901.png'
import iconC1688_202030701 from '../assets/pallet-warehouse-mock/tertiary/cate-202030701.png'
import iconC1688_202028402 from '../assets/pallet-warehouse-mock/tertiary/cate-202028402.png'
import iconC1688_202028901 from '../assets/pallet-warehouse-mock/tertiary/cate-202028901.png'
import iconC1688_1042950 from '../assets/pallet-warehouse-mock/tertiary/cate-1042950.png'
import iconC1688_202147645 from '../assets/pallet-warehouse-mock/tertiary/cate-202147645.png'
import iconC1688_181303 from '../assets/pallet-warehouse-mock/tertiary/cate-181303.png'
import iconC1688_1033658 from '../assets/pallet-warehouse-mock/tertiary/cate-1033658.png'
import iconC1688_1033661 from '../assets/pallet-warehouse-mock/tertiary/cate-1033661.png'
import iconC1688_122982010 from '../assets/pallet-warehouse-mock/tertiary/cate-122982010.png'
import iconC1688_1033660 from '../assets/pallet-warehouse-mock/tertiary/cate-1033660.png'
import iconC1688_123648004 from '../assets/pallet-warehouse-mock/tertiary/cate-123648004.png'
import iconC1688_122992009 from '../assets/pallet-warehouse-mock/tertiary/cate-122992009.png'
import iconC1688_122982011 from '../assets/pallet-warehouse-mock/tertiary/cate-122982011.png'
import iconC1688_201332716 from '../assets/pallet-warehouse-mock/tertiary/cate-201332716.png'
import iconC1688_122988010 from '../assets/pallet-warehouse-mock/tertiary/cate-122988010.png'
import iconC1688_201371903 from '../assets/pallet-warehouse-mock/tertiary/cate-201371903.png'
import iconC1688_123752006 from '../assets/pallet-warehouse-mock/tertiary/cate-123752006.png'
import iconC1688_201375701 from '../assets/pallet-warehouse-mock/tertiary/cate-201375701.png'
import iconC1688_201359402 from '../assets/pallet-warehouse-mock/tertiary/cate-201359402.png'
import iconC1688_201878001 from '../assets/pallet-warehouse-mock/tertiary/cate-201878001.png'
import iconC1688_122986008 from '../assets/pallet-warehouse-mock/tertiary/cate-122986008.png'
import iconC1688_201358702 from '../assets/pallet-warehouse-mock/tertiary/cate-201358702.png'
import iconC1688_122984010 from '../assets/pallet-warehouse-mock/tertiary/cate-122984010.png'
import iconC1688_201351403 from '../assets/pallet-warehouse-mock/tertiary/cate-201351403.png'
import iconC1688_1033664 from '../assets/pallet-warehouse-mock/tertiary/cate-1033664.png'
import iconC1688_201330613 from '../assets/pallet-warehouse-mock/tertiary/cate-201330613.png'
import iconC1688_201376001 from '../assets/pallet-warehouse-mock/tertiary/cate-201376001.png'
import iconC1688_201357202 from '../assets/pallet-warehouse-mock/tertiary/cate-201357202.png'
import iconC1688_124736030 from '../assets/pallet-warehouse-mock/tertiary/cate-124736030.png'
import iconC1688_201563815 from '../assets/pallet-warehouse-mock/tertiary/cate-201563815.png'
import iconC1688_201376101 from '../assets/pallet-warehouse-mock/tertiary/cate-201376101.png'
import iconC1688_201376201 from '../assets/pallet-warehouse-mock/tertiary/cate-201376201.png'
import iconC1688_1033662 from '../assets/pallet-warehouse-mock/tertiary/cate-1033662.png'
import iconC1688_201374502 from '../assets/pallet-warehouse-mock/tertiary/cate-201374502.png'
import iconC1688_201375901 from '../assets/pallet-warehouse-mock/tertiary/cate-201375901.png'
import iconC1688_122984011 from '../assets/pallet-warehouse-mock/tertiary/cate-122984011.png'
import iconC1688_122990006 from '../assets/pallet-warehouse-mock/tertiary/cate-122990006.png'
import iconC1688_201352804 from '../assets/pallet-warehouse-mock/tertiary/cate-201352804.png'
import iconC1688_122984012 from '../assets/pallet-warehouse-mock/tertiary/cate-122984012.png'
import iconC1688_201375801 from '../assets/pallet-warehouse-mock/tertiary/cate-201375801.png'
import iconC1688_201376002 from '../assets/pallet-warehouse-mock/tertiary/cate-201376002.png'
import iconC1688_122992008 from '../assets/pallet-warehouse-mock/tertiary/cate-122992008.png'
import iconC1688_201374902 from '../assets/pallet-warehouse-mock/tertiary/cate-201374902.png'
import iconC1688_201351704 from '../assets/pallet-warehouse-mock/tertiary/cate-201351704.png'
import iconC1688_201371402 from '../assets/pallet-warehouse-mock/tertiary/cate-201371402.png'
import iconC1688_122988011 from '../assets/pallet-warehouse-mock/tertiary/cate-122988011.png'
import iconC1688_201352406 from '../assets/pallet-warehouse-mock/tertiary/cate-201352406.png'
import iconC1688_122986007 from '../assets/pallet-warehouse-mock/tertiary/cate-122986007.png'
import iconC1688_122986002 from '../assets/pallet-warehouse-mock/tertiary/cate-122986002.png'
import iconC1688_122992005 from '../assets/pallet-warehouse-mock/tertiary/cate-122992005.png'
import iconC1688_122982003 from '../assets/pallet-warehouse-mock/tertiary/cate-122982003.png'
import iconC1688_202172501 from '../assets/pallet-warehouse-mock/tertiary/cate-202172501.png'
import iconC1688_181305 from '../assets/pallet-warehouse-mock/tertiary/cate-181305.png'
import iconC1688_122962005 from '../assets/pallet-warehouse-mock/tertiary/cate-122962005.png'
import iconC1688_122988003 from '../assets/pallet-warehouse-mock/tertiary/cate-122988003.png'
import iconC1688_201517702 from '../assets/pallet-warehouse-mock/tertiary/cate-201517702.png'
import iconC1688_201333110 from '../assets/pallet-warehouse-mock/tertiary/cate-201333110.png'
import iconC1688_1037283 from '../assets/pallet-warehouse-mock/tertiary/cate-1037283.png'
import iconC1688_201340411 from '../assets/pallet-warehouse-mock/tertiary/cate-201340411.png'
import iconC1688_201372301 from '../assets/pallet-warehouse-mock/tertiary/cate-201372301.png'
import iconC1688_201331613 from '../assets/pallet-warehouse-mock/tertiary/cate-201331613.png'
import iconC1688_181325 from '../assets/pallet-warehouse-mock/tertiary/cate-181325.png'
import iconC1688_122982005 from '../assets/pallet-warehouse-mock/tertiary/cate-122982005.png'
import iconC1688_201161804 from '../assets/pallet-warehouse-mock/tertiary/cate-201161804.png'
import iconC1688_201519901 from '../assets/pallet-warehouse-mock/tertiary/cate-201519901.png'
import iconC1688_1031849 from '../assets/pallet-warehouse-mock/tertiary/cate-1031849.png'
import iconC1688_1048135 from '../assets/pallet-warehouse-mock/tertiary/cate-1048135.png'
import iconC1688_122984006 from '../assets/pallet-warehouse-mock/tertiary/cate-122984006.png'
import iconC1688_122962008 from '../assets/pallet-warehouse-mock/tertiary/cate-122962008.png'
import iconC1688_201160305 from '../assets/pallet-warehouse-mock/tertiary/cate-201160305.png'
import iconC1688_201161109 from '../assets/pallet-warehouse-mock/tertiary/cate-201161109.png'
import iconC1688_124744034 from '../assets/pallet-warehouse-mock/tertiary/cate-124744034.png'
import iconC1688_1045521 from '../assets/pallet-warehouse-mock/tertiary/cate-1045521.png'
import iconC1688_123648007 from '../assets/pallet-warehouse-mock/tertiary/cate-123648007.png'
import iconC1688_201340412 from '../assets/pallet-warehouse-mock/tertiary/cate-201340412.png'
import iconC1688_1045532 from '../assets/pallet-warehouse-mock/tertiary/cate-1045532.png'
import iconC1688_123648006 from '../assets/pallet-warehouse-mock/tertiary/cate-123648006.png'
import iconC1688_201228317 from '../assets/pallet-warehouse-mock/tertiary/cate-201228317.png'
import iconC1688_201307405 from '../assets/pallet-warehouse-mock/tertiary/cate-201307405.png'
import iconC1688_201376501 from '../assets/pallet-warehouse-mock/tertiary/cate-201376501.png'
import iconC1688_1045530 from '../assets/pallet-warehouse-mock/tertiary/cate-1045530.png'
import iconC1688_124734035 from '../assets/pallet-warehouse-mock/tertiary/cate-124734035.png'
import iconC1688_123646003 from '../assets/pallet-warehouse-mock/tertiary/cate-123646003.png'
import iconC1688_123650002 from '../assets/pallet-warehouse-mock/tertiary/cate-123650002.png'
import iconC1688_124740032 from '../assets/pallet-warehouse-mock/tertiary/cate-124740032.png'
import iconC1688_1032031 from '../assets/pallet-warehouse-mock/tertiary/cate-1032031.png'
import iconC1688_1045529 from '../assets/pallet-warehouse-mock/tertiary/cate-1045529.png'
import iconC1688_1045531 from '../assets/pallet-warehouse-mock/tertiary/cate-1045531.png'
import iconC1688_201350501 from '../assets/pallet-warehouse-mock/tertiary/cate-201350501.png'
import iconC1688_201330313 from '../assets/pallet-warehouse-mock/tertiary/cate-201330313.png'
import iconC1688_123864001 from '../assets/pallet-warehouse-mock/tertiary/cate-123864001.png'
import iconC1688_201376401 from '../assets/pallet-warehouse-mock/tertiary/cate-201376401.png'
import iconC1688_201161110 from '../assets/pallet-warehouse-mock/tertiary/cate-201161110.png'
import iconC1688_122962002 from '../assets/pallet-warehouse-mock/tertiary/cate-122962002.png'
import iconC1688_122980002 from '../assets/pallet-warehouse-mock/tertiary/cate-122980002.png'
import iconC1688_123662002 from '../assets/pallet-warehouse-mock/tertiary/cate-123662002.png'
import iconC1688_122962003 from '../assets/pallet-warehouse-mock/tertiary/cate-122962003.png'
import iconC1688_122992003 from '../assets/pallet-warehouse-mock/tertiary/cate-122992003.png'
import iconC1688_122990001 from '../assets/pallet-warehouse-mock/tertiary/cate-122990001.png'
import iconC1688_122992002 from '../assets/pallet-warehouse-mock/tertiary/cate-122992002.png'
import iconC1688_122984002 from '../assets/pallet-warehouse-mock/tertiary/cate-122984002.png'
import iconC1688_122984001 from '../assets/pallet-warehouse-mock/tertiary/cate-122984001.png'
import iconC1688_122988009 from '../assets/pallet-warehouse-mock/tertiary/cate-122988009.png'
import iconC1688_201372303 from '../assets/pallet-warehouse-mock/tertiary/cate-201372303.png'
import iconC1688_201350601 from '../assets/pallet-warehouse-mock/tertiary/cate-201350601.png'
import iconC1688_122982001 from '../assets/pallet-warehouse-mock/tertiary/cate-122982001.png'
import iconC1688_122980001 from '../assets/pallet-warehouse-mock/tertiary/cate-122980001.png'
import iconC1688_122984003 from '../assets/pallet-warehouse-mock/tertiary/cate-122984003.png'
import iconC1688_1033668 from '../assets/pallet-warehouse-mock/tertiary/cate-1033668.png'
import iconC1688_1033666 from '../assets/pallet-warehouse-mock/tertiary/cate-1033666.png'
import iconC1688_1033670 from '../assets/pallet-warehouse-mock/tertiary/cate-1033670.png'
import iconC1688_1045669 from '../assets/pallet-warehouse-mock/tertiary/cate-1045669.png'
import iconC1688_122990002 from '../assets/pallet-warehouse-mock/tertiary/cate-122990002.png'
import iconC1688_1045648 from '../assets/pallet-warehouse-mock/tertiary/cate-1045648.png'
import iconC1688_1033667 from '../assets/pallet-warehouse-mock/tertiary/cate-1033667.png'
import iconC1688_201375601 from '../assets/pallet-warehouse-mock/tertiary/cate-201375601.png'
import iconC1688_201352037 from '../assets/pallet-warehouse-mock/tertiary/cate-201352037.png'
import iconC1688_201375301 from '../assets/pallet-warehouse-mock/tertiary/cate-201375301.png'
import iconC1688_201375501 from '../assets/pallet-warehouse-mock/tertiary/cate-201375501.png'
import iconC1688_201357140 from '../assets/pallet-warehouse-mock/tertiary/cate-201357140.png'
import iconC1688_201351742 from '../assets/pallet-warehouse-mock/tertiary/cate-201351742.png'
import iconC1688_1033669 from '../assets/pallet-warehouse-mock/tertiary/cate-1033669.png'
import iconC1688_201375401 from '../assets/pallet-warehouse-mock/tertiary/cate-201375401.png'
import iconC1688_201351650 from '../assets/pallet-warehouse-mock/tertiary/cate-201351650.png'
import iconC1688_124740031 from '../assets/pallet-warehouse-mock/tertiary/cate-124740031.png'
import iconC1688_124256005 from '../assets/pallet-warehouse-mock/tertiary/cate-124256005.png'
import iconC1688_10286 from '../assets/pallet-warehouse-mock/tertiary/cate-10286.png'
import iconC1688_122982002 from '../assets/pallet-warehouse-mock/tertiary/cate-122982002.png'
import iconC1688_122984004 from '../assets/pallet-warehouse-mock/tertiary/cate-122984004.png'
import iconC1688_122986004 from '../assets/pallet-warehouse-mock/tertiary/cate-122986004.png'
import iconC1688_122986001 from '../assets/pallet-warehouse-mock/tertiary/cate-122986001.png'
import iconC1688_201584201 from '../assets/pallet-warehouse-mock/tertiary/cate-201584201.png'
import iconC1688_122986003 from '../assets/pallet-warehouse-mock/tertiary/cate-122986003.png'
import iconC1688_122992004 from '../assets/pallet-warehouse-mock/tertiary/cate-122992004.png'
import iconC1688_201306303 from '../assets/pallet-warehouse-mock/tertiary/cate-201306303.png'
import iconC1688_201163109 from '../assets/pallet-warehouse-mock/tertiary/cate-201163109.png'
import iconC1688_201310102 from '../assets/pallet-warehouse-mock/tertiary/cate-201310102.png'
import iconC1688_201591202 from '../assets/pallet-warehouse-mock/tertiary/cate-201591202.png'
import iconC1688_181311 from '../assets/pallet-warehouse-mock/tertiary/cate-181311.png'
import iconC1688_122984008 from '../assets/pallet-warehouse-mock/tertiary/cate-122984008.png'
import iconC1688_122986006 from '../assets/pallet-warehouse-mock/tertiary/cate-122986006.png'
import iconC1688_122982009 from '../assets/pallet-warehouse-mock/tertiary/cate-122982009.png'
import iconC1688_122984009 from '../assets/pallet-warehouse-mock/tertiary/cate-122984009.png'
import iconC1688_122988006 from '../assets/pallet-warehouse-mock/tertiary/cate-122988006.png'
import iconC1688_122992007 from '../assets/pallet-warehouse-mock/tertiary/cate-122992007.png'
import iconC1688_123648005 from '../assets/pallet-warehouse-mock/tertiary/cate-123648005.png'
import iconC1688_201158809 from '../assets/pallet-warehouse-mock/tertiary/cate-201158809.png'
import iconC1688_122988013 from '../assets/pallet-warehouse-mock/tertiary/cate-122988013.png'
import iconC1688_122990007 from '../assets/pallet-warehouse-mock/tertiary/cate-122990007.png'
import iconC1688_122988012 from '../assets/pallet-warehouse-mock/tertiary/cate-122988012.png'
import iconC1688_1033663 from '../assets/pallet-warehouse-mock/tertiary/cate-1033663.png'
import iconC1688_122980006 from '../assets/pallet-warehouse-mock/tertiary/cate-122980006.png'
import iconC1688_122992012 from '../assets/pallet-warehouse-mock/tertiary/cate-122992012.png'
import iconC1688_122980007 from '../assets/pallet-warehouse-mock/tertiary/cate-122980007.png'
import iconC1688_126994076 from '../assets/pallet-warehouse-mock/tertiary/cate-126994076.png'
import iconC1688_122962013 from '../assets/pallet-warehouse-mock/tertiary/cate-122962013.png'
import iconC1688_201336406 from '../assets/pallet-warehouse-mock/tertiary/cate-201336406.png'
import iconC1688_201345603 from '../assets/pallet-warehouse-mock/tertiary/cate-201345603.png'
import iconC1688_201333114 from '../assets/pallet-warehouse-mock/tertiary/cate-201333114.png'
import iconC1688_122984015 from '../assets/pallet-warehouse-mock/tertiary/cate-122984015.png'
import iconC1688_122992011 from '../assets/pallet-warehouse-mock/tertiary/cate-122992011.png'
import iconC1688_122980008 from '../assets/pallet-warehouse-mock/tertiary/cate-122980008.png'
import iconC1688_202174504 from '../assets/pallet-warehouse-mock/tertiary/cate-202174504.png'
import iconC1688_201331817 from '../assets/pallet-warehouse-mock/tertiary/cate-201331817.png'
import iconC1688_201338605 from '../assets/pallet-warehouse-mock/tertiary/cate-201338605.png'
import iconC1688_201334105 from '../assets/pallet-warehouse-mock/tertiary/cate-201334105.png'
import iconC1688_201345402 from '../assets/pallet-warehouse-mock/tertiary/cate-201345402.png'
import iconC1688_201336405 from '../assets/pallet-warehouse-mock/tertiary/cate-201336405.png'
import iconC1688_201332004 from '../assets/pallet-warehouse-mock/tertiary/cate-201332004.png'
import iconC1688_201345903 from '../assets/pallet-warehouse-mock/tertiary/cate-201345903.png'
import iconC1688_122992001 from '../assets/pallet-warehouse-mock/tertiary/cate-122992001.png'
import iconC1688_124022003 from '../assets/pallet-warehouse-mock/tertiary/cate-124022003.png'
import iconC1688_201155706 from '../assets/pallet-warehouse-mock/tertiary/cate-201155706.png'
import iconC1688_201162208 from '../assets/pallet-warehouse-mock/tertiary/cate-201162208.png'
import iconC1688_201162807 from '../assets/pallet-warehouse-mock/tertiary/cate-201162807.png'
import iconC1688_201161203 from '../assets/pallet-warehouse-mock/tertiary/cate-201161203.png'
import iconC1688_201162206 from '../assets/pallet-warehouse-mock/tertiary/cate-201162206.png'
import iconC1688_201162602 from '../assets/pallet-warehouse-mock/tertiary/cate-201162602.png'
import iconC1688_201161202 from '../assets/pallet-warehouse-mock/tertiary/cate-201161202.png'
import iconC1688_201161107 from '../assets/pallet-warehouse-mock/tertiary/cate-201161107.png'
import iconC1688_201157304 from '../assets/pallet-warehouse-mock/tertiary/cate-201157304.png'
import iconC1688_1032026 from '../assets/pallet-warehouse-mock/tertiary/cate-1032026.png'
import iconC1688_1043076 from '../assets/pallet-warehouse-mock/tertiary/cate-1043076.png'
import iconC1688_1048136 from '../assets/pallet-warehouse-mock/tertiary/cate-1048136.png'
import iconC1688_122962010 from '../assets/pallet-warehouse-mock/tertiary/cate-122962010.png'
import iconC1688_122990004 from '../assets/pallet-warehouse-mock/tertiary/cate-122990004.png'
import iconC1688_201162306 from '../assets/pallet-warehouse-mock/tertiary/cate-201162306.png'
import iconC1688_201157905 from '../assets/pallet-warehouse-mock/tertiary/cate-201157905.png'
import iconC1688_201159106 from '../assets/pallet-warehouse-mock/tertiary/cate-201159106.png'
import iconC1688_201162405 from '../assets/pallet-warehouse-mock/tertiary/cate-201162405.png'
import iconC1688_201160505 from '../assets/pallet-warehouse-mock/tertiary/cate-201160505.png'
import iconC1688_201157706 from '../assets/pallet-warehouse-mock/tertiary/cate-201157706.png'
import iconC1688_201159104 from '../assets/pallet-warehouse-mock/tertiary/cate-201159104.png'
import iconC1688_201157607 from '../assets/pallet-warehouse-mock/tertiary/cate-201157607.png'
import iconC1688_201155904 from '../assets/pallet-warehouse-mock/tertiary/cate-201155904.png'
import iconC1688_201159804 from '../assets/pallet-warehouse-mock/tertiary/cate-201159804.png'
import iconC1688_201687704 from '../assets/pallet-warehouse-mock/tertiary/cate-201687704.png'
import iconC1688_201692102 from '../assets/pallet-warehouse-mock/tertiary/cate-201692102.png'
import iconC1688_201375302 from '../assets/pallet-warehouse-mock/tertiary/cate-201375302.png'
import iconC1688_201692904 from '../assets/pallet-warehouse-mock/tertiary/cate-201692904.png'
import iconC1688_201691003 from '../assets/pallet-warehouse-mock/tertiary/cate-201691003.png'
import iconC1688_1045593 from '../assets/pallet-warehouse-mock/tertiary/cate-1045593.png'
import iconC1688_126482002 from '../assets/pallet-warehouse-mock/tertiary/cate-126482002.png'
import iconC1688_181312 from '../assets/pallet-warehouse-mock/tertiary/cate-181312.png'
import iconC1688_1031836 from '../assets/pallet-warehouse-mock/tertiary/cate-1031836.png'
import iconC1688_124736019 from '../assets/pallet-warehouse-mock/tertiary/cate-124736019.png'
import iconC1688_121840001 from '../assets/pallet-warehouse-mock/tertiary/cate-121840001.png'
import iconC1688_121846002 from '../assets/pallet-warehouse-mock/tertiary/cate-121846002.png'
import iconC1688_121784004 from '../assets/pallet-warehouse-mock/tertiary/cate-121784004.png'
import iconC1688_121836002 from '../assets/pallet-warehouse-mock/tertiary/cate-121836002.png'
import iconC1688_121802003 from '../assets/pallet-warehouse-mock/tertiary/cate-121802003.png'
import iconC1688_121778004 from '../assets/pallet-warehouse-mock/tertiary/cate-121778004.png'
import iconC1688_121784003 from '../assets/pallet-warehouse-mock/tertiary/cate-121784003.png'
import iconC1688_122584001 from '../assets/pallet-warehouse-mock/tertiary/cate-122584001.png'
import iconC1688_121810003 from '../assets/pallet-warehouse-mock/tertiary/cate-121810003.png'
import iconC1688_201898101 from '../assets/pallet-warehouse-mock/tertiary/cate-201898101.png'
import iconC1688_201897301 from '../assets/pallet-warehouse-mock/tertiary/cate-201897301.png'
import iconC1688_121842001 from '../assets/pallet-warehouse-mock/tertiary/cate-121842001.png'
import iconC1688_201309806 from '../assets/pallet-warehouse-mock/tertiary/cate-201309806.png'
import iconC1688_201304507 from '../assets/pallet-warehouse-mock/tertiary/cate-201304507.png'
import iconC1688_201220511 from '../assets/pallet-warehouse-mock/tertiary/cate-201220511.png'
import iconC1688_121780003 from '../assets/pallet-warehouse-mock/tertiary/cate-121780003.png'
import iconC1688_201229809 from '../assets/pallet-warehouse-mock/tertiary/cate-201229809.png'
import iconC1688_121778003 from '../assets/pallet-warehouse-mock/tertiary/cate-121778003.png'
import iconC1688_201309909 from '../assets/pallet-warehouse-mock/tertiary/cate-201309909.png'
import iconC1688_122586001 from '../assets/pallet-warehouse-mock/tertiary/cate-122586001.png'
import iconC1688_201309405 from '../assets/pallet-warehouse-mock/tertiary/cate-201309405.png'
import iconC1688_201304209 from '../assets/pallet-warehouse-mock/tertiary/cate-201304209.png'
import iconC1688_121810004 from '../assets/pallet-warehouse-mock/tertiary/cate-121810004.png'
import iconC1688_201306406 from '../assets/pallet-warehouse-mock/tertiary/cate-201306406.png'
import iconC1688_201625901 from '../assets/pallet-warehouse-mock/tertiary/cate-201625901.png'
import iconC1688_201302008 from '../assets/pallet-warehouse-mock/tertiary/cate-201302008.png'
import iconC1688_201304306 from '../assets/pallet-warehouse-mock/tertiary/cate-201304306.png'
import iconC1688_201304806 from '../assets/pallet-warehouse-mock/tertiary/cate-201304806.png'
import iconC1688_201301109 from '../assets/pallet-warehouse-mock/tertiary/cate-201301109.png'
import iconC1688_122110003 from '../assets/pallet-warehouse-mock/tertiary/cate-122110003.png'
import iconC1688_200520003 from '../assets/pallet-warehouse-mock/tertiary/cate-200520003.png'
import iconC1688_200534001 from '../assets/pallet-warehouse-mock/tertiary/cate-200534001.png'
import iconC1688_201863104 from '../assets/pallet-warehouse-mock/tertiary/cate-201863104.png'
import iconC1688_201305504 from '../assets/pallet-warehouse-mock/tertiary/cate-201305504.png'
import iconC1688_201304911 from '../assets/pallet-warehouse-mock/tertiary/cate-201304911.png'
import iconC1688_201863702 from '../assets/pallet-warehouse-mock/tertiary/cate-201863702.png'
import iconC1688_122112001 from '../assets/pallet-warehouse-mock/tertiary/cate-122112001.png'
import iconC1688_201217710 from '../assets/pallet-warehouse-mock/tertiary/cate-201217710.png'
import iconC1688_201868702 from '../assets/pallet-warehouse-mock/tertiary/cate-201868702.png'
import iconC1688_201220215 from '../assets/pallet-warehouse-mock/tertiary/cate-201220215.png'
import iconC1688_201307107 from '../assets/pallet-warehouse-mock/tertiary/cate-201307107.png'
import iconC1688_121838001 from '../assets/pallet-warehouse-mock/tertiary/cate-121838001.png'
import iconC1688_121776005 from '../assets/pallet-warehouse-mock/tertiary/cate-121776005.png'
import iconC1688_201302508 from '../assets/pallet-warehouse-mock/tertiary/cate-201302508.png'
import iconC1688_201309705 from '../assets/pallet-warehouse-mock/tertiary/cate-201309705.png'
import iconC1688_121832004 from '../assets/pallet-warehouse-mock/tertiary/cate-121832004.png'
import iconC1688_201305908 from '../assets/pallet-warehouse-mock/tertiary/cate-201305908.png'
import iconC1688_201308609 from '../assets/pallet-warehouse-mock/tertiary/cate-201308609.png'
import iconC1688_201227806 from '../assets/pallet-warehouse-mock/tertiary/cate-201227806.png'
import iconC1688_201308610 from '../assets/pallet-warehouse-mock/tertiary/cate-201308610.png'
import iconC1688_201309004 from '../assets/pallet-warehouse-mock/tertiary/cate-201309004.png'
import iconC1688_121848001 from '../assets/pallet-warehouse-mock/tertiary/cate-121848001.png'
import iconC1688_121830003 from '../assets/pallet-warehouse-mock/tertiary/cate-121830003.png'
import iconC1688_121802005 from '../assets/pallet-warehouse-mock/tertiary/cate-121802005.png'
import iconC1688_201301507 from '../assets/pallet-warehouse-mock/tertiary/cate-201301507.png'
import iconC1688_124066001 from '../assets/pallet-warehouse-mock/tertiary/cate-124066001.png'
import iconC1688_1033755 from '../assets/pallet-warehouse-mock/tertiary/cate-1033755.png'
import iconC1688_124742032 from '../assets/pallet-warehouse-mock/tertiary/cate-124742032.png'
import iconC1688_1033758 from '../assets/pallet-warehouse-mock/tertiary/cate-1033758.png'
import iconC1688_201330213 from '../assets/pallet-warehouse-mock/tertiary/cate-201330213.png'
import iconC1688_124744038 from '../assets/pallet-warehouse-mock/tertiary/cate-124744038.png'
import iconC1688_121846004 from '../assets/pallet-warehouse-mock/tertiary/cate-121846004.png'
import iconC1688_122534002 from '../assets/pallet-warehouse-mock/tertiary/cate-122534002.png'
import iconC1688_125270018 from '../assets/pallet-warehouse-mock/tertiary/cate-125270018.png'
import iconC1688_125270020 from '../assets/pallet-warehouse-mock/tertiary/cate-125270020.png'
import iconC1688_122592001 from '../assets/pallet-warehouse-mock/tertiary/cate-122592001.png'
import iconC1688_122532002 from '../assets/pallet-warehouse-mock/tertiary/cate-122532002.png'
import iconC1688_121814005 from '../assets/pallet-warehouse-mock/tertiary/cate-121814005.png'
import iconC1688_125274011 from '../assets/pallet-warehouse-mock/tertiary/cate-125274011.png'
import iconC1688_125274010 from '../assets/pallet-warehouse-mock/tertiary/cate-125274010.png'
import iconC1688_121772002 from '../assets/pallet-warehouse-mock/tertiary/cate-121772002.png'
import iconC1688_121830002 from '../assets/pallet-warehouse-mock/tertiary/cate-121830002.png'
import iconC1688_121846003 from '../assets/pallet-warehouse-mock/tertiary/cate-121846003.png'
import iconC1688_121862002 from '../assets/pallet-warehouse-mock/tertiary/cate-121862002.png'
import iconC1688_121800002 from '../assets/pallet-warehouse-mock/tertiary/cate-121800002.png'
import iconC1688_125494001 from '../assets/pallet-warehouse-mock/tertiary/cate-125494001.png'
import iconC1688_121774006 from '../assets/pallet-warehouse-mock/tertiary/cate-121774006.png'
import iconC1688_121862003 from '../assets/pallet-warehouse-mock/tertiary/cate-121862003.png'
import iconC1688_125270019 from '../assets/pallet-warehouse-mock/tertiary/cate-125270019.png'
import iconC1688_125276005 from '../assets/pallet-warehouse-mock/tertiary/cate-125276005.png'
import iconC1688_125272008 from '../assets/pallet-warehouse-mock/tertiary/cate-125272008.png'
import iconC1688_121862001 from '../assets/pallet-warehouse-mock/tertiary/cate-121862001.png'
import iconC1688_121850004 from '../assets/pallet-warehouse-mock/tertiary/cate-121850004.png'
import iconC1688_125264017 from '../assets/pallet-warehouse-mock/tertiary/cate-125264017.png'
import iconC1688_125274012 from '../assets/pallet-warehouse-mock/tertiary/cate-125274012.png'
import iconC1688_121860002 from '../assets/pallet-warehouse-mock/tertiary/cate-121860002.png'
import iconC1688_121786004 from '../assets/pallet-warehouse-mock/tertiary/cate-121786004.png'
import iconC1688_121850003 from '../assets/pallet-warehouse-mock/tertiary/cate-121850003.png'
import iconC1688_1033759 from '../assets/pallet-warehouse-mock/tertiary/cate-1033759.png'
import iconC1688_201229009 from '../assets/pallet-warehouse-mock/tertiary/cate-201229009.png'
import iconC1688_124270001 from '../assets/pallet-warehouse-mock/tertiary/cate-124270001.png'
import iconC1688_201230513 from '../assets/pallet-warehouse-mock/tertiary/cate-201230513.png'
import iconC1688_122332004 from '../assets/pallet-warehouse-mock/tertiary/cate-122332004.png'
import iconC1688_124268001 from '../assets/pallet-warehouse-mock/tertiary/cate-124268001.png'
import iconC1688_121814004 from '../assets/pallet-warehouse-mock/tertiary/cate-121814004.png'
import iconC1688_121810005 from '../assets/pallet-warehouse-mock/tertiary/cate-121810005.png'
import iconC1688_121776004 from '../assets/pallet-warehouse-mock/tertiary/cate-121776004.png'
import iconC1688_121854002 from '../assets/pallet-warehouse-mock/tertiary/cate-121854002.png'
import iconC1688_121854001 from '../assets/pallet-warehouse-mock/tertiary/cate-121854001.png'
import iconC1688_121864001 from '../assets/pallet-warehouse-mock/tertiary/cate-121864001.png'
import iconC1688_121860001 from '../assets/pallet-warehouse-mock/tertiary/cate-121860001.png'
import iconC1688_121856001 from '../assets/pallet-warehouse-mock/tertiary/cate-121856001.png'
import iconC1688_121774005 from '../assets/pallet-warehouse-mock/tertiary/cate-121774005.png'
import iconC1688_121814003 from '../assets/pallet-warehouse-mock/tertiary/cate-121814003.png'
import iconC1688_121844002 from '../assets/pallet-warehouse-mock/tertiary/cate-121844002.png'
import iconC1688_121774004 from '../assets/pallet-warehouse-mock/tertiary/cate-121774004.png'
import iconC1688_121850002 from '../assets/pallet-warehouse-mock/tertiary/cate-121850002.png'
import iconC1688_121828002 from '../assets/pallet-warehouse-mock/tertiary/cate-121828002.png'
import iconC1688_121862004 from '../assets/pallet-warehouse-mock/tertiary/cate-121862004.png'
import iconC1688_121852001 from '../assets/pallet-warehouse-mock/tertiary/cate-121852001.png'
import iconC1688_121836004 from '../assets/pallet-warehouse-mock/tertiary/cate-121836004.png'
import iconC1688_121784005 from '../assets/pallet-warehouse-mock/tertiary/cate-121784005.png'
import iconC1688_121778006 from '../assets/pallet-warehouse-mock/tertiary/cate-121778006.png'
import iconC1688_121778007 from '../assets/pallet-warehouse-mock/tertiary/cate-121778007.png'
import iconC1688_121782004 from '../assets/pallet-warehouse-mock/tertiary/cate-121782004.png'
import iconC1688_121824002 from '../assets/pallet-warehouse-mock/tertiary/cate-121824002.png'
import iconC1688_121780002 from '../assets/pallet-warehouse-mock/tertiary/cate-121780002.png'
import iconC1688_201872901 from '../assets/pallet-warehouse-mock/tertiary/cate-201872901.png'
import iconC1688_121846001 from '../assets/pallet-warehouse-mock/tertiary/cate-121846001.png'
import iconC1688_121832001 from '../assets/pallet-warehouse-mock/tertiary/cate-121832001.png'
import iconC1688_121852002 from '../assets/pallet-warehouse-mock/tertiary/cate-121852002.png'
import iconC1688_124744030 from '../assets/pallet-warehouse-mock/tertiary/cate-124744030.png'
import iconC1688_123290004 from '../assets/pallet-warehouse-mock/tertiary/cate-123290004.png'
import iconC1688_201304913 from '../assets/pallet-warehouse-mock/tertiary/cate-201304913.png'
import iconC1688_201159805 from '../assets/pallet-warehouse-mock/tertiary/cate-201159805.png'
import iconC1688_124264003 from '../assets/pallet-warehouse-mock/tertiary/cate-124264003.png'
import iconC1688_121832002 from '../assets/pallet-warehouse-mock/tertiary/cate-121832002.png'
import iconC1688_121812002 from '../assets/pallet-warehouse-mock/tertiary/cate-121812002.png'
import iconC1688_201859504 from '../assets/pallet-warehouse-mock/tertiary/cate-201859504.png'
import iconC1688_201859003 from '../assets/pallet-warehouse-mock/tertiary/cate-201859003.png'
import iconC1688_201353806 from '../assets/pallet-warehouse-mock/tertiary/cate-201353806.png'
import iconC1688_121834001 from '../assets/pallet-warehouse-mock/tertiary/cate-121834001.png'
import iconC1688_121804002 from '../assets/pallet-warehouse-mock/tertiary/cate-121804002.png'
import iconC1688_200544002 from '../assets/pallet-warehouse-mock/tertiary/cate-200544002.png'
import iconC1688_201864207 from '../assets/pallet-warehouse-mock/tertiary/cate-201864207.png'
import iconC1688_200518003 from '../assets/pallet-warehouse-mock/tertiary/cate-200518003.png'
import iconC1688_200544001 from '../assets/pallet-warehouse-mock/tertiary/cate-200544001.png'
import iconC1688_201863904 from '../assets/pallet-warehouse-mock/tertiary/cate-201863904.png'
import iconC1688_200542001 from '../assets/pallet-warehouse-mock/tertiary/cate-200542001.png'
import iconC1688_201156105 from '../assets/pallet-warehouse-mock/tertiary/cate-201156105.png'
import iconC1688_201217818 from '../assets/pallet-warehouse-mock/tertiary/cate-201217818.png'
import iconC1688_201872801 from '../assets/pallet-warehouse-mock/tertiary/cate-201872801.png'
import iconC1688_201864105 from '../assets/pallet-warehouse-mock/tertiary/cate-201864105.png'
import iconC1688_123736008 from '../assets/pallet-warehouse-mock/tertiary/cate-123736008.png'
import iconC1688_1046648 from '../assets/pallet-warehouse-mock/tertiary/cate-1046648.png'
import iconC1688_117 from '../assets/pallet-warehouse-mock/tertiary/cate-117.png'
import iconC1688_1046647 from '../assets/pallet-warehouse-mock/tertiary/cate-1046647.png'
import iconC1688_122 from '../assets/pallet-warehouse-mock/tertiary/cate-122.png'
import iconC1688_121836001 from '../assets/pallet-warehouse-mock/tertiary/cate-121836001.png'
import iconC1688_200524002 from '../assets/pallet-warehouse-mock/tertiary/cate-200524002.png'
import iconC1688_200532002 from '../assets/pallet-warehouse-mock/tertiary/cate-200532002.png'
import iconC1688_121782003 from '../assets/pallet-warehouse-mock/tertiary/cate-121782003.png'
import iconC1688_200540001 from '../assets/pallet-warehouse-mock/tertiary/cate-200540001.png'
import iconC1688_200518002 from '../assets/pallet-warehouse-mock/tertiary/cate-200518002.png'
import iconC1688_121786005 from '../assets/pallet-warehouse-mock/tertiary/cate-121786005.png'
import iconC1688_121804004 from '../assets/pallet-warehouse-mock/tertiary/cate-121804004.png'
import iconC1688_124190012 from '../assets/pallet-warehouse-mock/tertiary/cate-124190012.png'
import iconC1688_1045490 from '../assets/pallet-warehouse-mock/tertiary/cate-1045490.png'
import iconC1688_1045487 from '../assets/pallet-warehouse-mock/tertiary/cate-1045487.png'
import iconC1688_1045491 from '../assets/pallet-warehouse-mock/tertiary/cate-1045491.png'
import iconC1688_1033741 from '../assets/pallet-warehouse-mock/tertiary/cate-1033741.png'
import iconC1688_1045488 from '../assets/pallet-warehouse-mock/tertiary/cate-1045488.png'
import iconC1688_1033748 from '../assets/pallet-warehouse-mock/tertiary/cate-1033748.png'
import iconC1688_1033749 from '../assets/pallet-warehouse-mock/tertiary/cate-1033749.png'
import iconC1688_126018001 from '../assets/pallet-warehouse-mock/tertiary/cate-126018001.png'
import iconC1688_1033743 from '../assets/pallet-warehouse-mock/tertiary/cate-1033743.png'
import iconC1688_1045514 from '../assets/pallet-warehouse-mock/tertiary/cate-1045514.png'
import iconC1688_1033747 from '../assets/pallet-warehouse-mock/tertiary/cate-1033747.png'
import iconC1688_1045489 from '../assets/pallet-warehouse-mock/tertiary/cate-1045489.png'
import iconC1688_1033745 from '../assets/pallet-warehouse-mock/tertiary/cate-1033745.png'
import iconC1688_125504001 from '../assets/pallet-warehouse-mock/tertiary/cate-125504001.png'
import iconC1688_125502001 from '../assets/pallet-warehouse-mock/tertiary/cate-125502001.png'
import iconC1688_125500001 from '../assets/pallet-warehouse-mock/tertiary/cate-125500001.png'
import iconC1688_10016 from '../assets/pallet-warehouse-mock/tertiary/cate-10016.png'
import iconC1688_1046605 from '../assets/pallet-warehouse-mock/tertiary/cate-1046605.png'
import iconC1688_1045493 from '../assets/pallet-warehouse-mock/tertiary/cate-1045493.png'
import iconC1688_1033701 from '../assets/pallet-warehouse-mock/tertiary/cate-1033701.png'
import iconC1688_1045515 from '../assets/pallet-warehouse-mock/tertiary/cate-1045515.png'
import iconC1688_1045497 from '../assets/pallet-warehouse-mock/tertiary/cate-1045497.png'
import iconC1688_121844001 from '../assets/pallet-warehouse-mock/tertiary/cate-121844001.png'
import iconC1688_121830001 from '../assets/pallet-warehouse-mock/tertiary/cate-121830001.png'
import iconC1688_1046768 from '../assets/pallet-warehouse-mock/tertiary/cate-1046768.png'
import iconC1688_1032771 from '../assets/pallet-warehouse-mock/tertiary/cate-1032771.png'
import iconC1688_1032768 from '../assets/pallet-warehouse-mock/tertiary/cate-1032768.png'
import iconC1688_1032770 from '../assets/pallet-warehouse-mock/tertiary/cate-1032770.png'
import iconC1688_122794008 from '../assets/pallet-warehouse-mock/tertiary/cate-122794008.png'
import iconC1688_1032769 from '../assets/pallet-warehouse-mock/tertiary/cate-1032769.png'
import iconC1688_1032766 from '../assets/pallet-warehouse-mock/tertiary/cate-1032766.png'
import iconC1688_1037949 from '../assets/pallet-warehouse-mock/tertiary/cate-1037949.png'
import iconC1688_201308616 from '../assets/pallet-warehouse-mock/tertiary/cate-201308616.png'
import iconC1688_123858002 from '../assets/pallet-warehouse-mock/tertiary/cate-123858002.png'
import iconC1688_123858003 from '../assets/pallet-warehouse-mock/tertiary/cate-123858003.png'
import iconC1688_123620001 from '../assets/pallet-warehouse-mock/tertiary/cate-123620001.png'
import iconC1688_1035217 from '../assets/pallet-warehouse-mock/tertiary/cate-1035217.png'
import iconC1688_201770902 from '../assets/pallet-warehouse-mock/tertiary/cate-201770902.png'
import iconC1688_122798003 from '../assets/pallet-warehouse-mock/tertiary/cate-122798003.png'
import iconC1688_122744005 from '../assets/pallet-warehouse-mock/tertiary/cate-122744005.png'
import iconC1688_127876014 from '../assets/pallet-warehouse-mock/tertiary/cate-127876014.png'
import iconC1688_1045065 from '../assets/pallet-warehouse-mock/tertiary/cate-1045065.png'
import iconC1688_127890015 from '../assets/pallet-warehouse-mock/tertiary/cate-127890015.png'
import iconC1688_127902014 from '../assets/pallet-warehouse-mock/tertiary/cate-127902014.png'
import iconC1688_201348401 from '../assets/pallet-warehouse-mock/tertiary/cate-201348401.png'
import iconC1688_1032772 from '../assets/pallet-warehouse-mock/tertiary/cate-1032772.png'
import iconC1688_201334221 from '../assets/pallet-warehouse-mock/tertiary/cate-201334221.png'
import iconC1688_127872009 from '../assets/pallet-warehouse-mock/tertiary/cate-127872009.png'
import iconC1688_127870013 from '../assets/pallet-warehouse-mock/tertiary/cate-127870013.png'
import iconC1688_201772202 from '../assets/pallet-warehouse-mock/tertiary/cate-201772202.png'
import iconC1688_127926012 from '../assets/pallet-warehouse-mock/tertiary/cate-127926012.png'
import iconC1688_1032271 from '../assets/pallet-warehouse-mock/tertiary/cate-1032271.png'
import iconC1688_1046771 from '../assets/pallet-warehouse-mock/tertiary/cate-1046771.png'
import iconC1688_1032293 from '../assets/pallet-warehouse-mock/tertiary/cate-1032293.png'
import iconC1688_1034971 from '../assets/pallet-warehouse-mock/tertiary/cate-1034971.png'
import iconC1688_1032292 from '../assets/pallet-warehouse-mock/tertiary/cate-1032292.png'
import iconC1688_121188012 from '../assets/pallet-warehouse-mock/tertiary/cate-121188012.png'
import iconC1688_121192020 from '../assets/pallet-warehouse-mock/tertiary/cate-121192020.png'
import iconC1688_1046772 from '../assets/pallet-warehouse-mock/tertiary/cate-1046772.png'
import iconC1688_1032287 from '../assets/pallet-warehouse-mock/tertiary/cate-1032287.png'
import iconC1688_1034973 from '../assets/pallet-warehouse-mock/tertiary/cate-1034973.png'
import iconC1688_1046793 from '../assets/pallet-warehouse-mock/tertiary/cate-1046793.png'
import iconC1688_10221 from '../assets/pallet-warehouse-mock/tertiary/cate-10221.png'
import iconC1688_122272001 from '../assets/pallet-warehouse-mock/tertiary/cate-122272001.png'
import iconC1688_1034970 from '../assets/pallet-warehouse-mock/tertiary/cate-1034970.png'
import iconC1688_1034972 from '../assets/pallet-warehouse-mock/tertiary/cate-1034972.png'
import iconC1688_121192021 from '../assets/pallet-warehouse-mock/tertiary/cate-121192021.png'
import iconC1688_126512002 from '../assets/pallet-warehouse-mock/tertiary/cate-126512002.png'
import iconC1688_201867202 from '../assets/pallet-warehouse-mock/tertiary/cate-201867202.png'
import iconC1688_126508003 from '../assets/pallet-warehouse-mock/tertiary/cate-126508003.png'
import iconC1688_1034969 from '../assets/pallet-warehouse-mock/tertiary/cate-1034969.png'
import iconC1688_1034974 from '../assets/pallet-warehouse-mock/tertiary/cate-1034974.png'
import iconC1688_1034975 from '../assets/pallet-warehouse-mock/tertiary/cate-1034975.png'
import iconC1688_126480002 from '../assets/pallet-warehouse-mock/tertiary/cate-126480002.png'
import iconC1688_121188013 from '../assets/pallet-warehouse-mock/tertiary/cate-121188013.png'
import iconC1688_126476004 from '../assets/pallet-warehouse-mock/tertiary/cate-126476004.png'
import iconC1688_1046770 from '../assets/pallet-warehouse-mock/tertiary/cate-1046770.png'
import iconC1688_1032291 from '../assets/pallet-warehouse-mock/tertiary/cate-1032291.png'
import iconC1688_124190017 from '../assets/pallet-warehouse-mock/tertiary/cate-124190017.png'
import iconC1688_124262008 from '../assets/pallet-warehouse-mock/tertiary/cate-124262008.png'
import iconC1688_126562002 from '../assets/pallet-warehouse-mock/tertiary/cate-126562002.png'
import iconC1688_124274002 from '../assets/pallet-warehouse-mock/tertiary/cate-124274002.png'
import iconC1688_124270006 from '../assets/pallet-warehouse-mock/tertiary/cate-124270006.png'
import iconC1688_124272006 from '../assets/pallet-warehouse-mock/tertiary/cate-124272006.png'
import iconC1688_123616018 from '../assets/pallet-warehouse-mock/tertiary/cate-123616018.png'
import iconC1688_124274003 from '../assets/pallet-warehouse-mock/tertiary/cate-124274003.png'
import iconC1688_124268006 from '../assets/pallet-warehouse-mock/tertiary/cate-124268006.png'
import iconC1688_124264006 from '../assets/pallet-warehouse-mock/tertiary/cate-124264006.png'
import iconC1688_124280001 from '../assets/pallet-warehouse-mock/tertiary/cate-124280001.png'
import iconC1688_124188004 from '../assets/pallet-warehouse-mock/tertiary/cate-124188004.png'
import iconC1688_124190018 from '../assets/pallet-warehouse-mock/tertiary/cate-124190018.png'
import iconC1688_121192024 from '../assets/pallet-warehouse-mock/tertiary/cate-121192024.png'
import iconC1688_1032267 from '../assets/pallet-warehouse-mock/tertiary/cate-1032267.png'
import iconC1688_1046769 from '../assets/pallet-warehouse-mock/tertiary/cate-1046769.png'
import iconC1688_123854003 from '../assets/pallet-warehouse-mock/tertiary/cate-123854003.png'
import iconC1688_1032767 from '../assets/pallet-warehouse-mock/tertiary/cate-1032767.png'
import iconC1688_123618001 from '../assets/pallet-warehouse-mock/tertiary/cate-123618001.png'
import iconC1688_121192017 from '../assets/pallet-warehouse-mock/tertiary/cate-121192017.png'
import iconC1688_201883804 from '../assets/pallet-warehouse-mock/tertiary/cate-201883804.png'
import iconC1688_1034963 from '../assets/pallet-warehouse-mock/tertiary/cate-1034963.png'
import iconC1688_121186009 from '../assets/pallet-warehouse-mock/tertiary/cate-121186009.png'
import iconC1688_1032295 from '../assets/pallet-warehouse-mock/tertiary/cate-1032295.png'
import iconC1688_121192026 from '../assets/pallet-warehouse-mock/tertiary/cate-121192026.png'
import iconC1688_1032299 from '../assets/pallet-warehouse-mock/tertiary/cate-1032299.png'
import iconC1688_1034965 from '../assets/pallet-warehouse-mock/tertiary/cate-1034965.png'
import iconC1688_1032290 from '../assets/pallet-warehouse-mock/tertiary/cate-1032290.png'
import iconC1688_1033934 from '../assets/pallet-warehouse-mock/tertiary/cate-1033934.png'
import iconC1688_10225 from '../assets/pallet-warehouse-mock/tertiary/cate-10225.png'
import iconC1688_1032288 from '../assets/pallet-warehouse-mock/tertiary/cate-1032288.png'
import iconC1688_126584002 from '../assets/pallet-warehouse-mock/tertiary/cate-126584002.png'
import iconC1688_123618012 from '../assets/pallet-warehouse-mock/tertiary/cate-123618012.png'
import iconC1688_123622017 from '../assets/pallet-warehouse-mock/tertiary/cate-123622017.png'
import iconC1688_201345719 from '../assets/pallet-warehouse-mock/tertiary/cate-201345719.png'
import iconC1688_126582001 from '../assets/pallet-warehouse-mock/tertiary/cate-126582001.png'
import iconC1688_1032296 from '../assets/pallet-warehouse-mock/tertiary/cate-1032296.png'
import iconC1688_201331327 from '../assets/pallet-warehouse-mock/tertiary/cate-201331327.png'
import iconC1688_201340127 from '../assets/pallet-warehouse-mock/tertiary/cate-201340127.png'
import iconC1688_126586001 from '../assets/pallet-warehouse-mock/tertiary/cate-126586001.png'
import iconC1688_126572002 from '../assets/pallet-warehouse-mock/tertiary/cate-126572002.png'
import iconC1688_123644001 from '../assets/pallet-warehouse-mock/tertiary/cate-123644001.png'
import iconC1688_123642001 from '../assets/pallet-warehouse-mock/tertiary/cate-123642001.png'
import iconC1688_123612010 from '../assets/pallet-warehouse-mock/tertiary/cate-123612010.png'
import iconC1688_1032294 from '../assets/pallet-warehouse-mock/tertiary/cate-1032294.png'
import iconC1688_126572003 from '../assets/pallet-warehouse-mock/tertiary/cate-126572003.png'
import iconC1688_1032349 from '../assets/pallet-warehouse-mock/tertiary/cate-1032349.png'
import iconC1688_1032338 from '../assets/pallet-warehouse-mock/tertiary/cate-1032338.png'
import iconC1688_1032346 from '../assets/pallet-warehouse-mock/tertiary/cate-1032346.png'
import iconC1688_121192033 from '../assets/pallet-warehouse-mock/tertiary/cate-121192033.png'
import iconC1688_1036911 from '../assets/pallet-warehouse-mock/tertiary/cate-1036911.png'
import iconC1688_1046922 from '../assets/pallet-warehouse-mock/tertiary/cate-1046922.png'
import iconC1688_1032347 from '../assets/pallet-warehouse-mock/tertiary/cate-1032347.png'
import iconC1688_1034976 from '../assets/pallet-warehouse-mock/tertiary/cate-1034976.png'
import iconC1688_1034977 from '../assets/pallet-warehouse-mock/tertiary/cate-1034977.png'
import iconC1688_123616012 from '../assets/pallet-warehouse-mock/tertiary/cate-123616012.png'
import iconC1688_121186014 from '../assets/pallet-warehouse-mock/tertiary/cate-121186014.png'
import iconC1688_1032342 from '../assets/pallet-warehouse-mock/tertiary/cate-1032342.png'
import iconC1688_123610006 from '../assets/pallet-warehouse-mock/tertiary/cate-123610006.png'
import iconC1688_1034979 from '../assets/pallet-warehouse-mock/tertiary/cate-1034979.png'
import iconC1688_121186013 from '../assets/pallet-warehouse-mock/tertiary/cate-121186013.png'
import iconC1688_1032344 from '../assets/pallet-warehouse-mock/tertiary/cate-1032344.png'
import iconC1688_121192032 from '../assets/pallet-warehouse-mock/tertiary/cate-121192032.png'
import iconC1688_1032348 from '../assets/pallet-warehouse-mock/tertiary/cate-1032348.png'
import iconC1688_123616011 from '../assets/pallet-warehouse-mock/tertiary/cate-123616011.png'
import iconC1688_1034978 from '../assets/pallet-warehouse-mock/tertiary/cate-1034978.png'
import iconC1688_1046759 from '../assets/pallet-warehouse-mock/tertiary/cate-1046759.png'
import iconC1688_1046762 from '../assets/pallet-warehouse-mock/tertiary/cate-1046762.png'
import iconC1688_1046763 from '../assets/pallet-warehouse-mock/tertiary/cate-1046763.png'
import iconC1688_121192016 from '../assets/pallet-warehouse-mock/tertiary/cate-121192016.png'
import iconC1688_1046821 from '../assets/pallet-warehouse-mock/tertiary/cate-1046821.png'
import iconC1688_201346515 from '../assets/pallet-warehouse-mock/tertiary/cate-201346515.png'
import iconC1688_121192011 from '../assets/pallet-warehouse-mock/tertiary/cate-121192011.png'
import iconC1688_121192012 from '../assets/pallet-warehouse-mock/tertiary/cate-121192012.png'
import iconC1688_121192015 from '../assets/pallet-warehouse-mock/tertiary/cate-121192015.png'
import iconC1688_123616002 from '../assets/pallet-warehouse-mock/tertiary/cate-123616002.png'
import iconC1688_201339717 from '../assets/pallet-warehouse-mock/tertiary/cate-201339717.png'
import iconC1688_201340017 from '../assets/pallet-warehouse-mock/tertiary/cate-201340017.png'
import iconC1688_1046765 from '../assets/pallet-warehouse-mock/tertiary/cate-1046765.png'
import iconC1688_121192019 from '../assets/pallet-warehouse-mock/tertiary/cate-121192019.png'
import iconC1688_123618011 from '../assets/pallet-warehouse-mock/tertiary/cate-123618011.png'
import iconC1688_123610002 from '../assets/pallet-warehouse-mock/tertiary/cate-123610002.png'
import iconC1688_122938005 from '../assets/pallet-warehouse-mock/tertiary/cate-122938005.png'
import iconC1688_123862004 from '../assets/pallet-warehouse-mock/tertiary/cate-123862004.png'
import iconC1688_126580002 from '../assets/pallet-warehouse-mock/tertiary/cate-126580002.png'
import iconC1688_126576003 from '../assets/pallet-warehouse-mock/tertiary/cate-126576003.png'
import iconC1688_121190020 from '../assets/pallet-warehouse-mock/tertiary/cate-121190020.png'
import iconC1688_121188017 from '../assets/pallet-warehouse-mock/tertiary/cate-121188017.png'
import iconC1688_121188016 from '../assets/pallet-warehouse-mock/tertiary/cate-121188016.png'
import iconC1688_123618002 from '../assets/pallet-warehouse-mock/tertiary/cate-123618002.png'
import iconC1688_123612006 from '../assets/pallet-warehouse-mock/tertiary/cate-123612006.png'
import iconC1688_123616013 from '../assets/pallet-warehouse-mock/tertiary/cate-123616013.png'
import iconC1688_122218011 from '../assets/pallet-warehouse-mock/tertiary/cate-122218011.png'
import iconC1688_123608012 from '../assets/pallet-warehouse-mock/tertiary/cate-123608012.png'
import iconC1688_123610014 from '../assets/pallet-warehouse-mock/tertiary/cate-123610014.png'
import iconC1688_123618009 from '../assets/pallet-warehouse-mock/tertiary/cate-123618009.png'
import iconC1688_125064002 from '../assets/pallet-warehouse-mock/tertiary/cate-125064002.png'
import iconC1688_123612013 from '../assets/pallet-warehouse-mock/tertiary/cate-123612013.png'
import iconC1688_123616017 from '../assets/pallet-warehouse-mock/tertiary/cate-123616017.png'
import iconC1688_123622009 from '../assets/pallet-warehouse-mock/tertiary/cate-123622009.png'
import iconC1688_123618005 from '../assets/pallet-warehouse-mock/tertiary/cate-123618005.png'
import iconC1688_122274001 from '../assets/pallet-warehouse-mock/tertiary/cate-122274001.png'
import iconC1688_122218012 from '../assets/pallet-warehouse-mock/tertiary/cate-122218012.png'
import iconC1688_122258003 from '../assets/pallet-warehouse-mock/tertiary/cate-122258003.png'
import iconC1688_123610007 from '../assets/pallet-warehouse-mock/tertiary/cate-123610007.png'
import iconC1688_123622010 from '../assets/pallet-warehouse-mock/tertiary/cate-123622010.png'
import iconC1688_122268002 from '../assets/pallet-warehouse-mock/tertiary/cate-122268002.png'
import iconC1688_123610008 from '../assets/pallet-warehouse-mock/tertiary/cate-123610008.png'
import iconC1688_122278001 from '../assets/pallet-warehouse-mock/tertiary/cate-122278001.png'
import iconC1688_122240007 from '../assets/pallet-warehouse-mock/tertiary/cate-122240007.png'
import iconC1688_1032279 from '../assets/pallet-warehouse-mock/tertiary/cate-1032279.png'
import iconC1688_1035280 from '../assets/pallet-warehouse-mock/tertiary/cate-1035280.png'
import iconC1688_1035273 from '../assets/pallet-warehouse-mock/tertiary/cate-1035273.png'
import iconC1688_1035275 from '../assets/pallet-warehouse-mock/tertiary/cate-1035275.png'
import iconC1688_1035274 from '../assets/pallet-warehouse-mock/tertiary/cate-1035274.png'
import iconC1688_1035279 from '../assets/pallet-warehouse-mock/tertiary/cate-1035279.png'
import iconC1688_1035278 from '../assets/pallet-warehouse-mock/tertiary/cate-1035278.png'
import iconC1688_1032285 from '../assets/pallet-warehouse-mock/tertiary/cate-1032285.png'
import iconC1688_1032283 from '../assets/pallet-warehouse-mock/tertiary/cate-1032283.png'
import iconC1688_1035276 from '../assets/pallet-warehouse-mock/tertiary/cate-1035276.png'
import iconC1688_10223 from '../assets/pallet-warehouse-mock/tertiary/cate-10223.png'
import iconC1688_1034968 from '../assets/pallet-warehouse-mock/tertiary/cate-1034968.png'
import iconC1688_1032284 from '../assets/pallet-warehouse-mock/tertiary/cate-1032284.png'
import iconC1688_1032298 from '../assets/pallet-warehouse-mock/tertiary/cate-1032298.png'
import iconC1688_10226 from '../assets/pallet-warehouse-mock/tertiary/cate-10226.png'
import iconC1688_1032273 from '../assets/pallet-warehouse-mock/tertiary/cate-1032273.png'
import iconC1688_1036007 from '../assets/pallet-warehouse-mock/tertiary/cate-1036007.png'
import iconC1688_1037947 from '../assets/pallet-warehouse-mock/tertiary/cate-1037947.png'
import iconC1688_1032277 from '../assets/pallet-warehouse-mock/tertiary/cate-1032277.png'
import iconC1688_10222 from '../assets/pallet-warehouse-mock/tertiary/cate-10222.png'
import iconC1688_1032275 from '../assets/pallet-warehouse-mock/tertiary/cate-1032275.png'
import iconC1688_1032274 from '../assets/pallet-warehouse-mock/tertiary/cate-1032274.png'
import iconC1688_1032276 from '../assets/pallet-warehouse-mock/tertiary/cate-1032276.png'
import iconC1688_1032266 from '../assets/pallet-warehouse-mock/tertiary/cate-1032266.png'
import iconC1688_1032286 from '../assets/pallet-warehouse-mock/tertiary/cate-1032286.png'
import iconC1688_122276001 from '../assets/pallet-warehouse-mock/tertiary/cate-122276001.png'
import iconC1688_122264002 from '../assets/pallet-warehouse-mock/tertiary/cate-122264002.png'
import iconC1688_126584001 from '../assets/pallet-warehouse-mock/tertiary/cate-126584001.png'
import iconC1688_122198006 from '../assets/pallet-warehouse-mock/tertiary/cate-122198006.png'
import iconC1688_121192022 from '../assets/pallet-warehouse-mock/tertiary/cate-121192022.png'
import iconC1688_122196009 from '../assets/pallet-warehouse-mock/tertiary/cate-122196009.png'
import iconC1688_123612007 from '../assets/pallet-warehouse-mock/tertiary/cate-123612007.png'
import iconC1688_122268003 from '../assets/pallet-warehouse-mock/tertiary/cate-122268003.png'
import iconC1688_123610016 from '../assets/pallet-warehouse-mock/tertiary/cate-123610016.png'
import iconC1688_123622008 from '../assets/pallet-warehouse-mock/tertiary/cate-123622008.png'
import iconC1688_123618014 from '../assets/pallet-warehouse-mock/tertiary/cate-123618014.png'
import iconC1688_123616022 from '../assets/pallet-warehouse-mock/tertiary/cate-123616022.png'
import iconC1688_123612017 from '../assets/pallet-warehouse-mock/tertiary/cate-123612017.png'
import iconC1688_123622018 from '../assets/pallet-warehouse-mock/tertiary/cate-123622018.png'
import iconC1688_123608013 from '../assets/pallet-warehouse-mock/tertiary/cate-123608013.png'
import iconC1688_123616021 from '../assets/pallet-warehouse-mock/tertiary/cate-123616021.png'
import iconC1688_1035256 from '../assets/pallet-warehouse-mock/tertiary/cate-1035256.png'
import iconC1688_1035255 from '../assets/pallet-warehouse-mock/tertiary/cate-1035255.png'
import iconC1688_122220007 from '../assets/pallet-warehouse-mock/tertiary/cate-122220007.png'
import iconC1688_123620011 from '../assets/pallet-warehouse-mock/tertiary/cate-123620011.png'
import iconC1688_122254004 from '../assets/pallet-warehouse-mock/tertiary/cate-122254004.png'
import iconC1688_123620012 from '../assets/pallet-warehouse-mock/tertiary/cate-123620012.png'
import iconC1688_1034962 from '../assets/pallet-warehouse-mock/tertiary/cate-1034962.png'
import iconC1688_1039216 from '../assets/pallet-warehouse-mock/tertiary/cate-1039216.png'
import iconC1688_122258004 from '../assets/pallet-warehouse-mock/tertiary/cate-122258004.png'
import iconC1688_1034895 from '../assets/pallet-warehouse-mock/tertiary/cate-1034895.png'
import iconC1688_1035253 from '../assets/pallet-warehouse-mock/tertiary/cate-1035253.png'
import iconC1688_1035251 from '../assets/pallet-warehouse-mock/tertiary/cate-1035251.png'
import iconC1688_1032345 from '../assets/pallet-warehouse-mock/tertiary/cate-1032345.png'
import iconC1688_1035254 from '../assets/pallet-warehouse-mock/tertiary/cate-1035254.png'
import iconC1688_122198007 from '../assets/pallet-warehouse-mock/tertiary/cate-122198007.png'
import iconC1688_123616016 from '../assets/pallet-warehouse-mock/tertiary/cate-123616016.png'
import iconC1688_123612014 from '../assets/pallet-warehouse-mock/tertiary/cate-123612014.png'
import iconC1688_1034980 from '../assets/pallet-warehouse-mock/tertiary/cate-1034980.png'
import iconC1688_123610011 from '../assets/pallet-warehouse-mock/tertiary/cate-123610011.png'
import iconC1688_122280001 from '../assets/pallet-warehouse-mock/tertiary/cate-122280001.png'
import iconC1688_123622005 from '../assets/pallet-warehouse-mock/tertiary/cate-123622005.png'
import iconC1688_122222005 from '../assets/pallet-warehouse-mock/tertiary/cate-122222005.png'
import iconC1688_123608016 from '../assets/pallet-warehouse-mock/tertiary/cate-123608016.png'
import iconC1688_123622016 from '../assets/pallet-warehouse-mock/tertiary/cate-123622016.png'
import iconC1688_123620014 from '../assets/pallet-warehouse-mock/tertiary/cate-123620014.png'
import iconC1688_123610012 from '../assets/pallet-warehouse-mock/tertiary/cate-123610012.png'
import iconC1688_1034981 from '../assets/pallet-warehouse-mock/tertiary/cate-1034981.png'
import iconC1688_123616007 from '../assets/pallet-warehouse-mock/tertiary/cate-123616007.png'
import iconC1688_123616008 from '../assets/pallet-warehouse-mock/tertiary/cate-123616008.png'
import iconC1688_10206 from '../assets/pallet-warehouse-mock/tertiary/cate-10206.png'
import iconC1688_155 from '../assets/pallet-warehouse-mock/tertiary/cate-155.png'
import iconC1688_1032300 from '../assets/pallet-warehouse-mock/tertiary/cate-1032300.png'
import iconC1688_1032301 from '../assets/pallet-warehouse-mock/tertiary/cate-1032301.png'
import iconC1688_10205 from '../assets/pallet-warehouse-mock/tertiary/cate-10205.png'
import iconC1688_1032307 from '../assets/pallet-warehouse-mock/tertiary/cate-1032307.png'
import iconC1688_1009 from '../assets/pallet-warehouse-mock/tertiary/cate-1009.png'
import iconC1688_1032303 from '../assets/pallet-warehouse-mock/tertiary/cate-1032303.png'
import iconC1688_1032306 from '../assets/pallet-warehouse-mock/tertiary/cate-1032306.png'
import iconC1688_10207 from '../assets/pallet-warehouse-mock/tertiary/cate-10207.png'
import iconC1688_1035901 from '../assets/pallet-warehouse-mock/tertiary/cate-1035901.png'
import iconC1688_1042959 from '../assets/pallet-warehouse-mock/tertiary/cate-1042959.png'
import iconC1688_127448001 from '../assets/pallet-warehouse-mock/tertiary/cate-127448001.png'
import iconC1688_522 from '../assets/pallet-warehouse-mock/tertiary/cate-522.png'
import iconC1688_124952008 from '../assets/pallet-warehouse-mock/tertiary/cate-124952008.png'
import iconC1688_1043447 from '../assets/pallet-warehouse-mock/tertiary/cate-1043447.png'
import iconC1688_1035902 from '../assets/pallet-warehouse-mock/tertiary/cate-1035902.png'
import iconC1688_126568002 from '../assets/pallet-warehouse-mock/tertiary/cate-126568002.png'
import iconC1688_1042956 from '../assets/pallet-warehouse-mock/tertiary/cate-1042956.png'
import iconC1688_1035904 from '../assets/pallet-warehouse-mock/tertiary/cate-1035904.png'
import iconC1688_127894004 from '../assets/pallet-warehouse-mock/tertiary/cate-127894004.png'
import iconC1688_1036071 from '../assets/pallet-warehouse-mock/tertiary/cate-1036071.png'
import iconC1688_1035245 from '../assets/pallet-warehouse-mock/tertiary/cate-1035245.png'
import iconC1688_1036072 from '../assets/pallet-warehouse-mock/tertiary/cate-1036072.png'
import iconC1688_1036074 from '../assets/pallet-warehouse-mock/tertiary/cate-1036074.png'
import iconC1688_1036078 from '../assets/pallet-warehouse-mock/tertiary/cate-1036078.png'
import iconC1688_125070002 from '../assets/pallet-warehouse-mock/tertiary/cate-125070002.png'
import iconC1688_1035244 from '../assets/pallet-warehouse-mock/tertiary/cate-1035244.png'
import iconC1688_1036076 from '../assets/pallet-warehouse-mock/tertiary/cate-1036076.png'
import iconC1688_1035246 from '../assets/pallet-warehouse-mock/tertiary/cate-1035246.png'
import iconC1688_1036077 from '../assets/pallet-warehouse-mock/tertiary/cate-1036077.png'
import iconC1688_1036073 from '../assets/pallet-warehouse-mock/tertiary/cate-1036073.png'
import iconC1688_202051413 from '../assets/pallet-warehouse-mock/tertiary/cate-202051413.png'
import iconC1688_1036075 from '../assets/pallet-warehouse-mock/tertiary/cate-1036075.png'
import iconC1688_126580001 from '../assets/pallet-warehouse-mock/tertiary/cate-126580001.png'
import iconC1688_202058507 from '../assets/pallet-warehouse-mock/tertiary/cate-202058507.png'
import iconC1688_1035247 from '../assets/pallet-warehouse-mock/tertiary/cate-1035247.png'
import iconC1688_127894003 from '../assets/pallet-warehouse-mock/tertiary/cate-127894003.png'
import iconC1688_1035811 from '../assets/pallet-warehouse-mock/tertiary/cate-1035811.png'
import iconC1688_1035812 from '../assets/pallet-warehouse-mock/tertiary/cate-1035812.png'
import iconC1688_10201 from '../assets/pallet-warehouse-mock/tertiary/cate-10201.png'
import iconC1688_1034995 from '../assets/pallet-warehouse-mock/tertiary/cate-1034995.png'
import iconC1688_1034994 from '../assets/pallet-warehouse-mock/tertiary/cate-1034994.png'
import iconC1688_10202 from '../assets/pallet-warehouse-mock/tertiary/cate-10202.png'
import iconC1688_10200 from '../assets/pallet-warehouse-mock/tertiary/cate-10200.png'
import iconC1688_1036826 from '../assets/pallet-warehouse-mock/tertiary/cate-1036826.png'
import iconC1688_1036066 from '../assets/pallet-warehouse-mock/tertiary/cate-1036066.png'
import iconC1688_1036653 from '../assets/pallet-warehouse-mock/tertiary/cate-1036653.png'
import iconC1688_10199 from '../assets/pallet-warehouse-mock/tertiary/cate-10199.png'
import iconC1688_10198 from '../assets/pallet-warehouse-mock/tertiary/cate-10198.png'
import iconC1688_1036070 from '../assets/pallet-warehouse-mock/tertiary/cate-1036070.png'
import iconC1688_127766005 from '../assets/pallet-warehouse-mock/tertiary/cate-127766005.png'
import iconC1688_127156001 from '../assets/pallet-warehouse-mock/tertiary/cate-127156001.png'
import iconC1688_1036068 from '../assets/pallet-warehouse-mock/tertiary/cate-1036068.png'
import iconC1688_1036652 from '../assets/pallet-warehouse-mock/tertiary/cate-1036652.png'
import iconC1688_127756004 from '../assets/pallet-warehouse-mock/tertiary/cate-127756004.png'
import iconC1688_1036063 from '../assets/pallet-warehouse-mock/tertiary/cate-1036063.png'
import iconC1688_201232213 from '../assets/pallet-warehouse-mock/tertiary/cate-201232213.png'
import iconC1688_50912 from '../assets/pallet-warehouse-mock/tertiary/cate-50912.png'
import iconC1688_1036069 from '../assets/pallet-warehouse-mock/tertiary/cate-1036069.png'
import iconC1688_124278004 from '../assets/pallet-warehouse-mock/tertiary/cate-124278004.png'
import iconC1688_1036065 from '../assets/pallet-warehouse-mock/tertiary/cate-1036065.png'
import iconC1688_1036064 from '../assets/pallet-warehouse-mock/tertiary/cate-1036064.png'
import iconC1688_202056805 from '../assets/pallet-warehouse-mock/tertiary/cate-202056805.png'
import iconC1688_1036067 from '../assets/pallet-warehouse-mock/tertiary/cate-1036067.png'
import iconC1688_1034992 from '../assets/pallet-warehouse-mock/tertiary/cate-1034992.png'
import iconC1688_1032319 from '../assets/pallet-warehouse-mock/tertiary/cate-1032319.png'
import iconC1688_127752005 from '../assets/pallet-warehouse-mock/tertiary/cate-127752005.png'
import iconC1688_1034987 from '../assets/pallet-warehouse-mock/tertiary/cate-1034987.png'
import iconC1688_1036657 from '../assets/pallet-warehouse-mock/tertiary/cate-1036657.png'
import iconC1688_1032315 from '../assets/pallet-warehouse-mock/tertiary/cate-1032315.png'
import iconC1688_1034984 from '../assets/pallet-warehouse-mock/tertiary/cate-1034984.png'
import iconC1688_1035898 from '../assets/pallet-warehouse-mock/tertiary/cate-1035898.png'
import iconC1688_1032316 from '../assets/pallet-warehouse-mock/tertiary/cate-1032316.png'
import iconC1688_1032311 from '../assets/pallet-warehouse-mock/tertiary/cate-1032311.png'
import iconC1688_1034991 from '../assets/pallet-warehouse-mock/tertiary/cate-1034991.png'
import iconC1688_1034989 from '../assets/pallet-warehouse-mock/tertiary/cate-1034989.png'
import iconC1688_1032320 from '../assets/pallet-warehouse-mock/tertiary/cate-1032320.png'
import iconC1688_1034993 from '../assets/pallet-warehouse-mock/tertiary/cate-1034993.png'
import iconC1688_1034983 from '../assets/pallet-warehouse-mock/tertiary/cate-1034983.png'
import iconC1688_1032312 from '../assets/pallet-warehouse-mock/tertiary/cate-1032312.png'
import iconC1688_1032318 from '../assets/pallet-warehouse-mock/tertiary/cate-1032318.png'
import iconC1688_1032322 from '../assets/pallet-warehouse-mock/tertiary/cate-1032322.png'
import iconC1688_1034985 from '../assets/pallet-warehouse-mock/tertiary/cate-1034985.png'
import iconC1688_1032317 from '../assets/pallet-warehouse-mock/tertiary/cate-1032317.png'
import iconC1688_1032323 from '../assets/pallet-warehouse-mock/tertiary/cate-1032323.png'
import iconC1688_1034986 from '../assets/pallet-warehouse-mock/tertiary/cate-1034986.png'
import iconC1688_1032324 from '../assets/pallet-warehouse-mock/tertiary/cate-1032324.png'
import iconC1688_201218927 from '../assets/pallet-warehouse-mock/tertiary/cate-201218927.png'
import iconC1688_1034988 from '../assets/pallet-warehouse-mock/tertiary/cate-1034988.png'
import iconC1688_1035899 from '../assets/pallet-warehouse-mock/tertiary/cate-1035899.png'
import iconC1688_1034982 from '../assets/pallet-warehouse-mock/tertiary/cate-1034982.png'
import iconC1688_201220927 from '../assets/pallet-warehouse-mock/tertiary/cate-201220927.png'
import iconC1688_1034990 from '../assets/pallet-warehouse-mock/tertiary/cate-1034990.png'
import iconC1688_1032314 from '../assets/pallet-warehouse-mock/tertiary/cate-1032314.png'
import iconC1688_127766004 from '../assets/pallet-warehouse-mock/tertiary/cate-127766004.png'
import iconC1688_1035900 from '../assets/pallet-warehouse-mock/tertiary/cate-1035900.png'
import iconC1688_1032325 from '../assets/pallet-warehouse-mock/tertiary/cate-1032325.png'
import iconC1688_1032313 from '../assets/pallet-warehouse-mock/tertiary/cate-1032313.png'
import iconC1688_201232216 from '../assets/pallet-warehouse-mock/tertiary/cate-201232216.png'
import iconC1688_1032354 from '../assets/pallet-warehouse-mock/tertiary/cate-1032354.png'
import iconC1688_1032350 from '../assets/pallet-warehouse-mock/tertiary/cate-1032350.png'
import iconC1688_1032352 from '../assets/pallet-warehouse-mock/tertiary/cate-1032352.png'
import iconC1688_1033573 from '../assets/pallet-warehouse-mock/tertiary/cate-1033573.png'
import iconC1688_1042665 from '../assets/pallet-warehouse-mock/tertiary/cate-1042665.png'
import iconC1688_1032351 from '../assets/pallet-warehouse-mock/tertiary/cate-1032351.png'
import iconC1688_126566003 from '../assets/pallet-warehouse-mock/tertiary/cate-126566003.png'
import iconC1688_124194007 from '../assets/pallet-warehouse-mock/tertiary/cate-124194007.png'
import iconC1688_127092001 from '../assets/pallet-warehouse-mock/tertiary/cate-127092001.png'
import iconC1688_1032251 from '../assets/pallet-warehouse-mock/tertiary/cate-1032251.png'
import iconC1688_201206403 from '../assets/pallet-warehouse-mock/tertiary/cate-201206403.png'
import iconC1688_127874002 from '../assets/pallet-warehouse-mock/tertiary/cate-127874002.png'
import iconC1688_1036546 from '../assets/pallet-warehouse-mock/tertiary/cate-1036546.png'
import iconC1688_127098001 from '../assets/pallet-warehouse-mock/tertiary/cate-127098001.png'
import iconC1688_1032252 from '../assets/pallet-warehouse-mock/tertiary/cate-1032252.png'
import iconC1688_124256003 from '../assets/pallet-warehouse-mock/tertiary/cate-124256003.png'
import iconC1688_126576001 from '../assets/pallet-warehouse-mock/tertiary/cate-126576001.png'
import iconC1688_127104001 from '../assets/pallet-warehouse-mock/tertiary/cate-127104001.png'
import iconC1688_126578001 from '../assets/pallet-warehouse-mock/tertiary/cate-126578001.png'
import iconC1688_127778005 from '../assets/pallet-warehouse-mock/tertiary/cate-127778005.png'
import iconC1688_201606402 from '../assets/pallet-warehouse-mock/tertiary/cate-201606402.png'
import iconC1688_202051711 from '../assets/pallet-warehouse-mock/tertiary/cate-202051711.png'
import iconC1688_1032248 from '../assets/pallet-warehouse-mock/tertiary/cate-1032248.png'
import iconC1688_127100001 from '../assets/pallet-warehouse-mock/tertiary/cate-127100001.png'
import iconC1688_10190 from '../assets/pallet-warehouse-mock/tertiary/cate-10190.png'
import iconC1688_127896002 from '../assets/pallet-warehouse-mock/tertiary/cate-127896002.png'
import iconC1688_126570004 from '../assets/pallet-warehouse-mock/tertiary/cate-126570004.png'
import iconC1688_201604501 from '../assets/pallet-warehouse-mock/tertiary/cate-201604501.png'
import iconC1688_127900001 from '../assets/pallet-warehouse-mock/tertiary/cate-127900001.png'
import iconC1688_1032250 from '../assets/pallet-warehouse-mock/tertiary/cate-1032250.png'
import iconC1688_127094001 from '../assets/pallet-warehouse-mock/tertiary/cate-127094001.png'
import iconC1688_201576823 from '../assets/pallet-warehouse-mock/tertiary/cate-201576823.png'
import iconC1688_125274014 from '../assets/pallet-warehouse-mock/tertiary/cate-125274014.png'
import iconC1688_127866002 from '../assets/pallet-warehouse-mock/tertiary/cate-127866002.png'
import iconC1688_127096001 from '../assets/pallet-warehouse-mock/tertiary/cate-127096001.png'
import iconC1688_127090002 from '../assets/pallet-warehouse-mock/tertiary/cate-127090002.png'
import iconC1688_201228823 from '../assets/pallet-warehouse-mock/tertiary/cate-201228823.png'
import iconC1688_201579414 from '../assets/pallet-warehouse-mock/tertiary/cate-201579414.png'
import iconC1688_1035013 from '../assets/pallet-warehouse-mock/tertiary/cate-1035013.png'
import iconC1688_201580821 from '../assets/pallet-warehouse-mock/tertiary/cate-201580821.png'
import iconC1688_127898001 from '../assets/pallet-warehouse-mock/tertiary/cate-127898001.png'
import iconC1688_201600202 from '../assets/pallet-warehouse-mock/tertiary/cate-201600202.png'
import iconC1688_201575317 from '../assets/pallet-warehouse-mock/tertiary/cate-201575317.png'
import iconC1688_201569417 from '../assets/pallet-warehouse-mock/tertiary/cate-201569417.png'
import iconC1688_1036547 from '../assets/pallet-warehouse-mock/tertiary/cate-1036547.png'
import iconC1688_127868005 from '../assets/pallet-warehouse-mock/tertiary/cate-127868005.png'
import iconC1688_127102001 from '../assets/pallet-warehouse-mock/tertiary/cate-127102001.png'
import iconC1688_127902001 from '../assets/pallet-warehouse-mock/tertiary/cate-127902001.png'
import iconC1688_201571025 from '../assets/pallet-warehouse-mock/tertiary/cate-201571025.png'
import iconC1688_201568930 from '../assets/pallet-warehouse-mock/tertiary/cate-201568930.png'
import iconC1688_124190004 from '../assets/pallet-warehouse-mock/tertiary/cate-124190004.png'
import iconC1688_201578725 from '../assets/pallet-warehouse-mock/tertiary/cate-201578725.png'
import iconC1688_201568221 from '../assets/pallet-warehouse-mock/tertiary/cate-201568221.png'
import iconC1688_201575224 from '../assets/pallet-warehouse-mock/tertiary/cate-201575224.png'
import iconC1688_201571323 from '../assets/pallet-warehouse-mock/tertiary/cate-201571323.png'
import iconC1688_127888003 from '../assets/pallet-warehouse-mock/tertiary/cate-127888003.png'
import iconC1688_127094002 from '../assets/pallet-warehouse-mock/tertiary/cate-127094002.png'
import iconC1688_1032265 from '../assets/pallet-warehouse-mock/tertiary/cate-1032265.png'
import iconC1688_201575122 from '../assets/pallet-warehouse-mock/tertiary/cate-201575122.png'
import iconC1688_201579518 from '../assets/pallet-warehouse-mock/tertiary/cate-201579518.png'
import iconC1688_1035028 from '../assets/pallet-warehouse-mock/tertiary/cate-1035028.png'
import iconC1688_1035020 from '../assets/pallet-warehouse-mock/tertiary/cate-1035020.png'
import iconC1688_1035033 from '../assets/pallet-warehouse-mock/tertiary/cate-1035033.png'
import iconC1688_1035016 from '../assets/pallet-warehouse-mock/tertiary/cate-1035016.png'
import iconC1688_1035029 from '../assets/pallet-warehouse-mock/tertiary/cate-1035029.png'
import iconC1688_1035031 from '../assets/pallet-warehouse-mock/tertiary/cate-1035031.png'
import iconC1688_1035027 from '../assets/pallet-warehouse-mock/tertiary/cate-1035027.png'
import iconC1688_1035019 from '../assets/pallet-warehouse-mock/tertiary/cate-1035019.png'
import iconC1688_1035021 from '../assets/pallet-warehouse-mock/tertiary/cate-1035021.png'
import iconC1688_1035030 from '../assets/pallet-warehouse-mock/tertiary/cate-1035030.png'
import iconC1688_1035023 from '../assets/pallet-warehouse-mock/tertiary/cate-1035023.png'
import iconC1688_1035018 from '../assets/pallet-warehouse-mock/tertiary/cate-1035018.png'
import iconC1688_1035026 from '../assets/pallet-warehouse-mock/tertiary/cate-1035026.png'
import iconC1688_1035025 from '../assets/pallet-warehouse-mock/tertiary/cate-1035025.png'
import iconC1688_1035032 from '../assets/pallet-warehouse-mock/tertiary/cate-1035032.png'
import iconC1688_1035024 from '../assets/pallet-warehouse-mock/tertiary/cate-1035024.png'
import iconC1688_1035022 from '../assets/pallet-warehouse-mock/tertiary/cate-1035022.png'
import iconC1688_1035017 from '../assets/pallet-warehouse-mock/tertiary/cate-1035017.png'
import iconC1688_202147943 from '../assets/pallet-warehouse-mock/tertiary/cate-202147943.png'
import iconC1688_10231 from '../assets/pallet-warehouse-mock/tertiary/cate-10231.png'
import iconC1688_1032310 from '../assets/pallet-warehouse-mock/tertiary/cate-1032310.png'
import iconC1688_10203 from '../assets/pallet-warehouse-mock/tertiary/cate-10203.png'
import iconC1688_1032309 from '../assets/pallet-warehouse-mock/tertiary/cate-1032309.png'
import iconC1688_1036654 from '../assets/pallet-warehouse-mock/tertiary/cate-1036654.png'
import iconC1688_10229 from '../assets/pallet-warehouse-mock/tertiary/cate-10229.png'
import iconC1688_1035651 from '../assets/pallet-warehouse-mock/tertiary/cate-1035651.png'
import iconC1688_201218627 from '../assets/pallet-warehouse-mock/tertiary/cate-201218627.png'
import iconC1688_10230 from '../assets/pallet-warehouse-mock/tertiary/cate-10230.png'
import iconC1688_10232 from '../assets/pallet-warehouse-mock/tertiary/cate-10232.png'
import iconC1688_1032308 from '../assets/pallet-warehouse-mock/tertiary/cate-1032308.png'
import iconC1688_1035228 from '../assets/pallet-warehouse-mock/tertiary/cate-1035228.png'
import iconC1688_1032990 from '../assets/pallet-warehouse-mock/tertiary/cate-1032990.png'
import iconC1688_1035222 from '../assets/pallet-warehouse-mock/tertiary/cate-1035222.png'
import iconC1688_1035223 from '../assets/pallet-warehouse-mock/tertiary/cate-1035223.png'
import iconC1688_1032260 from '../assets/pallet-warehouse-mock/tertiary/cate-1032260.png'
import iconC1688_1035227 from '../assets/pallet-warehouse-mock/tertiary/cate-1035227.png'
import iconC1688_1035226 from '../assets/pallet-warehouse-mock/tertiary/cate-1035226.png'
import iconC1688_1035225 from '../assets/pallet-warehouse-mock/tertiary/cate-1035225.png'
import iconC1688_1035224 from '../assets/pallet-warehouse-mock/tertiary/cate-1035224.png'
import iconC1688_201936002 from '../assets/pallet-warehouse-mock/tertiary/cate-201936002.png'
import iconC1688_201332814 from '../assets/pallet-warehouse-mock/tertiary/cate-201332814.png'
import iconC1688_201345518 from '../assets/pallet-warehouse-mock/tertiary/cate-201345518.png'
import iconC1688_201347604 from '../assets/pallet-warehouse-mock/tertiary/cate-201347604.png'
import iconC1688_201335426 from '../assets/pallet-warehouse-mock/tertiary/cate-201335426.png'
import iconC1688_201347104 from '../assets/pallet-warehouse-mock/tertiary/cate-201347104.png'
import iconC1688_201339311 from '../assets/pallet-warehouse-mock/tertiary/cate-201339311.png'
import iconC1688_201338521 from '../assets/pallet-warehouse-mock/tertiary/cate-201338521.png'
import iconC1688_201339425 from '../assets/pallet-warehouse-mock/tertiary/cate-201339425.png'
import iconC1688_201330115 from '../assets/pallet-warehouse-mock/tertiary/cate-201330115.png'
import iconC1688_201345621 from '../assets/pallet-warehouse-mock/tertiary/cate-201345621.png'
import iconC1688_1035243 from '../assets/pallet-warehouse-mock/tertiary/cate-1035243.png'
import iconC1688_1035241 from '../assets/pallet-warehouse-mock/tertiary/cate-1035241.png'
import iconC1688_201228012 from '../assets/pallet-warehouse-mock/tertiary/cate-201228012.png'
import iconC1688_1035240 from '../assets/pallet-warehouse-mock/tertiary/cate-1035240.png'
import iconC1688_202058709 from '../assets/pallet-warehouse-mock/tertiary/cate-202058709.png'
import iconC1688_1412 from '../assets/pallet-warehouse-mock/tertiary/cate-1412.png'
import iconC1688_10216 from '../assets/pallet-warehouse-mock/tertiary/cate-10216.png'
import iconC1688_127302003 from '../assets/pallet-warehouse-mock/tertiary/cate-127302003.png'
import iconC1688_1034996 from '../assets/pallet-warehouse-mock/tertiary/cate-1034996.png'
import iconC1688_202036011 from '../assets/pallet-warehouse-mock/tertiary/cate-202036011.png'
import iconC1688_202051414 from '../assets/pallet-warehouse-mock/tertiary/cate-202051414.png'
import iconC1688_1032261 from '../assets/pallet-warehouse-mock/tertiary/cate-1032261.png'
import iconC1688_1035001 from '../assets/pallet-warehouse-mock/tertiary/cate-1035001.png'
import iconC1688_127868004 from '../assets/pallet-warehouse-mock/tertiary/cate-127868004.png'
import iconC1688_1032262 from '../assets/pallet-warehouse-mock/tertiary/cate-1032262.png'
import iconC1688_1032263 from '../assets/pallet-warehouse-mock/tertiary/cate-1032263.png'
import iconC1688_1034997 from '../assets/pallet-warehouse-mock/tertiary/cate-1034997.png'
import iconC1688_1034998 from '../assets/pallet-warehouse-mock/tertiary/cate-1034998.png'
import iconC1688_1034999 from '../assets/pallet-warehouse-mock/tertiary/cate-1034999.png'
import iconC1688_1032364 from '../assets/pallet-warehouse-mock/tertiary/cate-1032364.png'
import iconC1688_1032356 from '../assets/pallet-warehouse-mock/tertiary/cate-1032356.png'
import iconC1688_1032355 from '../assets/pallet-warehouse-mock/tertiary/cate-1032355.png'
import iconC1688_1032363 from '../assets/pallet-warehouse-mock/tertiary/cate-1032363.png'
import iconC1688_1032362 from '../assets/pallet-warehouse-mock/tertiary/cate-1032362.png'
import iconC1688_1033684 from '../assets/pallet-warehouse-mock/tertiary/cate-1033684.png'
import iconC1688_1033683 from '../assets/pallet-warehouse-mock/tertiary/cate-1033683.png'
import iconC1688_1035239 from '../assets/pallet-warehouse-mock/tertiary/cate-1035239.png'
import iconC1688_1035234 from '../assets/pallet-warehouse-mock/tertiary/cate-1035234.png'
import iconC1688_127894006 from '../assets/pallet-warehouse-mock/tertiary/cate-127894006.png'
import iconC1688_1035813 from '../assets/pallet-warehouse-mock/tertiary/cate-1035813.png'
import iconC1688_127886004 from '../assets/pallet-warehouse-mock/tertiary/cate-127886004.png'
import iconC1688_1035236 from '../assets/pallet-warehouse-mock/tertiary/cate-1035236.png'
import iconC1688_1035235 from '../assets/pallet-warehouse-mock/tertiary/cate-1035235.png'
import iconC1688_1035238 from '../assets/pallet-warehouse-mock/tertiary/cate-1035238.png'
import iconC1688_202052112 from '../assets/pallet-warehouse-mock/tertiary/cate-202052112.png'
import iconC1688_201090001 from '../assets/pallet-warehouse-mock/tertiary/cate-201090001.png'
import iconC1688_201068002 from '../assets/pallet-warehouse-mock/tertiary/cate-201068002.png'
import iconC1688_202031404 from '../assets/pallet-warehouse-mock/tertiary/cate-202031404.png'
import iconC1688_202063106 from '../assets/pallet-warehouse-mock/tertiary/cate-202063106.png'
import iconC1688_201076001 from '../assets/pallet-warehouse-mock/tertiary/cate-201076001.png'
import iconC1688_1048234 from '../assets/pallet-warehouse-mock/tertiary/cate-1048234.png'
import iconC1688_1048253 from '../assets/pallet-warehouse-mock/tertiary/cate-1048253.png'
import iconC1688_1048266 from '../assets/pallet-warehouse-mock/tertiary/cate-1048266.png'
import iconC1688_127744002 from '../assets/pallet-warehouse-mock/tertiary/cate-127744002.png'
import iconC1688_1048240 from '../assets/pallet-warehouse-mock/tertiary/cate-1048240.png'
import iconC1688_127786001 from '../assets/pallet-warehouse-mock/tertiary/cate-127786001.png'
import iconC1688_1048251 from '../assets/pallet-warehouse-mock/tertiary/cate-1048251.png'
import iconC1688_1048261 from '../assets/pallet-warehouse-mock/tertiary/cate-1048261.png'
import iconC1688_1048254 from '../assets/pallet-warehouse-mock/tertiary/cate-1048254.png'
import iconC1688_1048267 from '../assets/pallet-warehouse-mock/tertiary/cate-1048267.png'
import iconC1688_1035000 from '../assets/pallet-warehouse-mock/tertiary/cate-1035000.png'
import iconC1688_1048265 from '../assets/pallet-warehouse-mock/tertiary/cate-1048265.png'
import iconC1688_1048231 from '../assets/pallet-warehouse-mock/tertiary/cate-1048231.png'
import iconC1688_1048250 from '../assets/pallet-warehouse-mock/tertiary/cate-1048250.png'
import iconC1688_1048258 from '../assets/pallet-warehouse-mock/tertiary/cate-1048258.png'
import iconC1688_1048252 from '../assets/pallet-warehouse-mock/tertiary/cate-1048252.png'
import iconC1688_1048236 from '../assets/pallet-warehouse-mock/tertiary/cate-1048236.png'
import iconC1688_1048262 from '../assets/pallet-warehouse-mock/tertiary/cate-1048262.png'
import iconC1688_1048260 from '../assets/pallet-warehouse-mock/tertiary/cate-1048260.png'
import iconC1688_1033941 from '../assets/pallet-warehouse-mock/tertiary/cate-1033941.png'
import iconC1688_1033942 from '../assets/pallet-warehouse-mock/tertiary/cate-1033942.png'
import iconC1688_1033939 from '../assets/pallet-warehouse-mock/tertiary/cate-1033939.png'
import iconC1688_1033940 from '../assets/pallet-warehouse-mock/tertiary/cate-1033940.png'
import iconC1688_127890002 from '../assets/pallet-warehouse-mock/tertiary/cate-127890002.png'
import iconC1688_1038209 from '../assets/pallet-warehouse-mock/tertiary/cate-1038209.png'
import iconC1688_127894005 from '../assets/pallet-warehouse-mock/tertiary/cate-127894005.png'
import iconC1688_127876003 from '../assets/pallet-warehouse-mock/tertiary/cate-127876003.png'
import iconC1688_127874003 from '../assets/pallet-warehouse-mock/tertiary/cate-127874003.png'
import iconC1688_515 from '../assets/pallet-warehouse-mock/tertiary/cate-515.png'
import iconC1688_127894002 from '../assets/pallet-warehouse-mock/tertiary/cate-127894002.png'
import iconC1688_125070012 from '../assets/pallet-warehouse-mock/tertiary/cate-125070012.png'
import iconC1688_125062019 from '../assets/pallet-warehouse-mock/tertiary/cate-125062019.png'
import iconC1688_125068006 from '../assets/pallet-warehouse-mock/tertiary/cate-125068006.png'
import iconC1688_202059107 from '../assets/pallet-warehouse-mock/tertiary/cate-202059107.png'
import iconC1688_127746004 from '../assets/pallet-warehouse-mock/tertiary/cate-127746004.png'
import iconC1688_127782004 from '../assets/pallet-warehouse-mock/tertiary/cate-127782004.png'
import iconC1688_127746005 from '../assets/pallet-warehouse-mock/tertiary/cate-127746005.png'
import iconC1688_127740008 from '../assets/pallet-warehouse-mock/tertiary/cate-127740008.png'
import iconC1688_127778006 from '../assets/pallet-warehouse-mock/tertiary/cate-127778006.png'
import iconC1688_127786002 from '../assets/pallet-warehouse-mock/tertiary/cate-127786002.png'
import iconC1688_127756005 from '../assets/pallet-warehouse-mock/tertiary/cate-127756005.png'
import iconC1688_127780003 from '../assets/pallet-warehouse-mock/tertiary/cate-127780003.png'
import iconC1688_127762003 from '../assets/pallet-warehouse-mock/tertiary/cate-127762003.png'
import iconC1688_127782005 from '../assets/pallet-warehouse-mock/tertiary/cate-127782005.png'
import iconC1688_1032258 from '../assets/pallet-warehouse-mock/tertiary/cate-1032258.png'
import iconC1688_1032259 from '../assets/pallet-warehouse-mock/tertiary/cate-1032259.png'
import iconC1688_1032256 from '../assets/pallet-warehouse-mock/tertiary/cate-1032256.png'
import iconC1688_127106001 from '../assets/pallet-warehouse-mock/tertiary/cate-127106001.png'
import iconC1688_127108001 from '../assets/pallet-warehouse-mock/tertiary/cate-127108001.png'
import iconC1688_1032264 from '../assets/pallet-warehouse-mock/tertiary/cate-1032264.png'
import iconC1688_1032254 from '../assets/pallet-warehouse-mock/tertiary/cate-1032254.png'
import iconC1688_1036544 from '../assets/pallet-warehouse-mock/tertiary/cate-1036544.png'
import iconC1688_1032257 from '../assets/pallet-warehouse-mock/tertiary/cate-1032257.png'
import iconC1688_1036545 from '../assets/pallet-warehouse-mock/tertiary/cate-1036545.png'
import iconC1688_1033919 from '../assets/pallet-warehouse-mock/tertiary/cate-1033919.png'
import iconC1688_1033924 from '../assets/pallet-warehouse-mock/tertiary/cate-1033924.png'
import iconC1688_1036202 from '../assets/pallet-warehouse-mock/tertiary/cate-1036202.png'
import iconC1688_1033918 from '../assets/pallet-warehouse-mock/tertiary/cate-1033918.png'
import iconC1688_1036197 from '../assets/pallet-warehouse-mock/tertiary/cate-1036197.png'
import iconC1688_1036200 from '../assets/pallet-warehouse-mock/tertiary/cate-1036200.png'
import iconC1688_1033912 from '../assets/pallet-warehouse-mock/tertiary/cate-1033912.png'
import iconC1688_1035907 from '../assets/pallet-warehouse-mock/tertiary/cate-1035907.png'
import iconC1688_127754004 from '../assets/pallet-warehouse-mock/tertiary/cate-127754004.png'
import iconC1688_127770005 from '../assets/pallet-warehouse-mock/tertiary/cate-127770005.png'
import iconC1688_127772007 from '../assets/pallet-warehouse-mock/tertiary/cate-127772007.png'
import iconC1688_125296001 from '../assets/pallet-warehouse-mock/tertiary/cate-125296001.png'
import iconC1688_125264018 from '../assets/pallet-warehouse-mock/tertiary/cate-125264018.png'
import iconC1688_125294001 from '../assets/pallet-warehouse-mock/tertiary/cate-125294001.png'
import iconC1688_125278010 from '../assets/pallet-warehouse-mock/tertiary/cate-125278010.png'
import iconC1688_125276008 from '../assets/pallet-warehouse-mock/tertiary/cate-125276008.png'
import iconC1688_125294002 from '../assets/pallet-warehouse-mock/tertiary/cate-125294002.png'
import iconC1688_125270021 from '../assets/pallet-warehouse-mock/tertiary/cate-125270021.png'
import iconC1688_125276009 from '../assets/pallet-warehouse-mock/tertiary/cate-125276009.png'
import iconC1688_127878003 from '../assets/pallet-warehouse-mock/tertiary/cate-127878003.png'
import iconC1688_1032249 from '../assets/pallet-warehouse-mock/tertiary/cate-1032249.png'
import iconC1688_127878002 from '../assets/pallet-warehouse-mock/tertiary/cate-127878002.png'
import iconC1688_127864002 from '../assets/pallet-warehouse-mock/tertiary/cate-127864002.png'
import iconC1688_290305 from '../assets/pallet-warehouse-mock/tertiary/cate-290305.png'
import iconC1688_201217934 from '../assets/pallet-warehouse-mock/tertiary/cate-201217934.png'
import iconC1688_201223340 from '../assets/pallet-warehouse-mock/tertiary/cate-201223340.png'
import iconC1688_201219526 from '../assets/pallet-warehouse-mock/tertiary/cate-201219526.png'
import iconC1688_123934006 from '../assets/pallet-warehouse-mock/tertiary/cate-123934006.png'
import iconC1688_123934005 from '../assets/pallet-warehouse-mock/tertiary/cate-123934005.png'
import iconC1688_1033213 from '../assets/pallet-warehouse-mock/tertiary/cate-1033213.png'
import iconC1688_123924011 from '../assets/pallet-warehouse-mock/tertiary/cate-123924011.png'
import iconC1688_123936002 from '../assets/pallet-warehouse-mock/tertiary/cate-123936002.png'
import iconC1688_201575118 from '../assets/pallet-warehouse-mock/tertiary/cate-201575118.png'
import iconC1688_123936001 from '../assets/pallet-warehouse-mock/tertiary/cate-123936001.png'
import iconC1688_123932008 from '../assets/pallet-warehouse-mock/tertiary/cate-123932008.png'
import iconC1688_123926003 from '../assets/pallet-warehouse-mock/tertiary/cate-123926003.png'
import iconC1688_123932005 from '../assets/pallet-warehouse-mock/tertiary/cate-123932005.png'
import iconC1688_123930005 from '../assets/pallet-warehouse-mock/tertiary/cate-123930005.png'
import iconC1688_202146254 from '../assets/pallet-warehouse-mock/tertiary/cate-202146254.png'
import iconC1688_1033226 from '../assets/pallet-warehouse-mock/tertiary/cate-1033226.png'
import iconC1688_1033229 from '../assets/pallet-warehouse-mock/tertiary/cate-1033229.png'
import iconC1688_1035639 from '../assets/pallet-warehouse-mock/tertiary/cate-1035639.png'
import iconC1688_1033227 from '../assets/pallet-warehouse-mock/tertiary/cate-1033227.png'
import iconC1688_1033225 from '../assets/pallet-warehouse-mock/tertiary/cate-1033225.png'
import iconC1688_1033224 from '../assets/pallet-warehouse-mock/tertiary/cate-1033224.png'
import iconC1688_1033222 from '../assets/pallet-warehouse-mock/tertiary/cate-1033222.png'
import iconC1688_201275448 from '../assets/pallet-warehouse-mock/tertiary/cate-201275448.png'
import iconC1688_202032506 from '../assets/pallet-warehouse-mock/tertiary/cate-202032506.png'
import iconC1688_1033223 from '../assets/pallet-warehouse-mock/tertiary/cate-1033223.png'
import iconC1688_201828501 from '../assets/pallet-warehouse-mock/tertiary/cate-201828501.png'
import iconC1688_1036742 from '../assets/pallet-warehouse-mock/tertiary/cate-1036742.png'
import iconC1688_201810102 from '../assets/pallet-warehouse-mock/tertiary/cate-201810102.png'
import iconC1688_202026407 from '../assets/pallet-warehouse-mock/tertiary/cate-202026407.png'
import iconC1688_202028802 from '../assets/pallet-warehouse-mock/tertiary/cate-202028802.png'
import iconC1688_202037202 from '../assets/pallet-warehouse-mock/tertiary/cate-202037202.png'
import iconC1688_202036302 from '../assets/pallet-warehouse-mock/tertiary/cate-202036302.png'
import iconC1688_202183601 from '../assets/pallet-warehouse-mock/tertiary/cate-202183601.png'
import iconC1688_202029104 from '../assets/pallet-warehouse-mock/tertiary/cate-202029104.png'
import iconC1688_202027203 from '../assets/pallet-warehouse-mock/tertiary/cate-202027203.png'
import iconC1688_202030902 from '../assets/pallet-warehouse-mock/tertiary/cate-202030902.png'
import iconC1688_202034503 from '../assets/pallet-warehouse-mock/tertiary/cate-202034503.png'
import iconC1688_202027003 from '../assets/pallet-warehouse-mock/tertiary/cate-202027003.png'
import iconC1688_202035303 from '../assets/pallet-warehouse-mock/tertiary/cate-202035303.png'
import iconC1688_124158006 from '../assets/pallet-warehouse-mock/tertiary/cate-124158006.png'
import iconC1688_1036663 from '../assets/pallet-warehouse-mock/tertiary/cate-1036663.png'
import iconC1688_1033212 from '../assets/pallet-warehouse-mock/tertiary/cate-1033212.png'
import iconC1688_124158004 from '../assets/pallet-warehouse-mock/tertiary/cate-124158004.png'
import iconC1688_124152008 from '../assets/pallet-warehouse-mock/tertiary/cate-124152008.png'
import iconC1688_202156328 from '../assets/pallet-warehouse-mock/tertiary/cate-202156328.png'
import iconC1688_124162004 from '../assets/pallet-warehouse-mock/tertiary/cate-124162004.png'
import iconC1688_124158005 from '../assets/pallet-warehouse-mock/tertiary/cate-124158005.png'
import iconC1688_124018008 from '../assets/pallet-warehouse-mock/tertiary/cate-124018008.png'
import iconC1688_124014012 from '../assets/pallet-warehouse-mock/tertiary/cate-124014012.png'
import iconC1688_124000011 from '../assets/pallet-warehouse-mock/tertiary/cate-124000011.png'
import iconC1688_201568525 from '../assets/pallet-warehouse-mock/tertiary/cate-201568525.png'
import iconC1688_1035650 from '../assets/pallet-warehouse-mock/tertiary/cate-1035650.png'
import iconC1688_201304428 from '../assets/pallet-warehouse-mock/tertiary/cate-201304428.png'
import iconC1688_201303725 from '../assets/pallet-warehouse-mock/tertiary/cate-201303725.png'
import iconC1688_201301525 from '../assets/pallet-warehouse-mock/tertiary/cate-201301525.png'
import iconC1688_1033205 from '../assets/pallet-warehouse-mock/tertiary/cate-1033205.png'
import iconC1688_1033196 from '../assets/pallet-warehouse-mock/tertiary/cate-1033196.png'
import iconC1688_1033197 from '../assets/pallet-warehouse-mock/tertiary/cate-1033197.png'
import iconC1688_1033194 from '../assets/pallet-warehouse-mock/tertiary/cate-1033194.png'
import iconC1688_1041268 from '../assets/pallet-warehouse-mock/tertiary/cate-1041268.png'
import iconC1688_1033193 from '../assets/pallet-warehouse-mock/tertiary/cate-1033193.png'
import iconC1688_1033199 from '../assets/pallet-warehouse-mock/tertiary/cate-1033199.png'
import iconC1688_1033195 from '../assets/pallet-warehouse-mock/tertiary/cate-1033195.png'
import iconC1688_1033203 from '../assets/pallet-warehouse-mock/tertiary/cate-1033203.png'
import iconC1688_1033198 from '../assets/pallet-warehouse-mock/tertiary/cate-1033198.png'
import iconC1688_1033200 from '../assets/pallet-warehouse-mock/tertiary/cate-1033200.png'
import iconC1688_1033202 from '../assets/pallet-warehouse-mock/tertiary/cate-1033202.png'
import iconC1688_1041267 from '../assets/pallet-warehouse-mock/tertiary/cate-1041267.png'
import iconC1688_1034323 from '../assets/pallet-warehouse-mock/tertiary/cate-1034323.png'
import iconC1688_1034306 from '../assets/pallet-warehouse-mock/tertiary/cate-1034306.png'
import iconC1688_1036590 from '../assets/pallet-warehouse-mock/tertiary/cate-1036590.png'
import iconC1688_1034329 from '../assets/pallet-warehouse-mock/tertiary/cate-1034329.png'
import iconC1688_1045451 from '../assets/pallet-warehouse-mock/tertiary/cate-1045451.png'
import iconC1688_1034325 from '../assets/pallet-warehouse-mock/tertiary/cate-1034325.png'
import iconC1688_1034328 from '../assets/pallet-warehouse-mock/tertiary/cate-1034328.png'
import iconC1688_1034324 from '../assets/pallet-warehouse-mock/tertiary/cate-1034324.png'
import iconC1688_1034330 from '../assets/pallet-warehouse-mock/tertiary/cate-1034330.png'
import iconC1688_1036833 from '../assets/pallet-warehouse-mock/tertiary/cate-1036833.png'
import iconC1688_1034326 from '../assets/pallet-warehouse-mock/tertiary/cate-1034326.png'
import iconC1688_1036830 from '../assets/pallet-warehouse-mock/tertiary/cate-1036830.png'
import iconC1688_1034327 from '../assets/pallet-warehouse-mock/tertiary/cate-1034327.png'
import iconC1688_1032567 from '../assets/pallet-warehouse-mock/tertiary/cate-1032567.png'
import iconC1688_126696002 from '../assets/pallet-warehouse-mock/tertiary/cate-126696002.png'
import iconC1688_201371905 from '../assets/pallet-warehouse-mock/tertiary/cate-201371905.png'
import iconC1688_1033208 from '../assets/pallet-warehouse-mock/tertiary/cate-1033208.png'
import iconC1688_201383402 from '../assets/pallet-warehouse-mock/tertiary/cate-201383402.png'
import iconC1688_201379423 from '../assets/pallet-warehouse-mock/tertiary/cate-201379423.png'
import iconC1688_201383601 from '../assets/pallet-warehouse-mock/tertiary/cate-201383601.png'
import iconC1688_201379405 from '../assets/pallet-warehouse-mock/tertiary/cate-201379405.png'
import iconC1688_201379505 from '../assets/pallet-warehouse-mock/tertiary/cate-201379505.png'
import iconC1688_201384513 from '../assets/pallet-warehouse-mock/tertiary/cate-201384513.png'
import iconC1688_201382120 from '../assets/pallet-warehouse-mock/tertiary/cate-201382120.png'
import iconC1688_201382703 from '../assets/pallet-warehouse-mock/tertiary/cate-201382703.png'
import iconC1688_201379115 from '../assets/pallet-warehouse-mock/tertiary/cate-201379115.png'
import iconC1688_201384421 from '../assets/pallet-warehouse-mock/tertiary/cate-201384421.png'
import iconC1688_201384420 from '../assets/pallet-warehouse-mock/tertiary/cate-201384420.png'
import iconC1688_201863302 from '../assets/pallet-warehouse-mock/tertiary/cate-201863302.png'
import iconC1688_201376303 from '../assets/pallet-warehouse-mock/tertiary/cate-201376303.png'
import iconC1688_201374925 from '../assets/pallet-warehouse-mock/tertiary/cate-201374925.png'
import iconC1688_201381316 from '../assets/pallet-warehouse-mock/tertiary/cate-201381316.png'
import iconC1688_201371407 from '../assets/pallet-warehouse-mock/tertiary/cate-201371407.png'
import iconC1688_201810601 from '../assets/pallet-warehouse-mock/tertiary/cate-201810601.png'
import iconC1688_1033217 from '../assets/pallet-warehouse-mock/tertiary/cate-1033217.png'
import iconC1688_1033219 from '../assets/pallet-warehouse-mock/tertiary/cate-1033219.png'
import iconC1688_1033221 from '../assets/pallet-warehouse-mock/tertiary/cate-1033221.png'
import iconC1688_202033903 from '../assets/pallet-warehouse-mock/tertiary/cate-202033903.png'
import iconC1688_202028803 from '../assets/pallet-warehouse-mock/tertiary/cate-202028803.png'
import iconC1688_201449601 from '../assets/pallet-warehouse-mock/tertiary/cate-201449601.png'
import iconC1688_202026902 from '../assets/pallet-warehouse-mock/tertiary/cate-202026902.png'
import iconC1688_202152329 from '../assets/pallet-warehouse-mock/tertiary/cate-202152329.png'
import iconC1688_201828401 from '../assets/pallet-warehouse-mock/tertiary/cate-201828401.png'
import iconC1688_1041281 from '../assets/pallet-warehouse-mock/tertiary/cate-1041281.png'
import iconC1688_202035302 from '../assets/pallet-warehouse-mock/tertiary/cate-202035302.png'
import iconC1688_202147040 from '../assets/pallet-warehouse-mock/tertiary/cate-202147040.png'
import iconC1688_1041280 from '../assets/pallet-warehouse-mock/tertiary/cate-1041280.png'
import iconC1688_202034903 from '../assets/pallet-warehouse-mock/tertiary/cate-202034903.png'
import iconC1688_202176811 from '../assets/pallet-warehouse-mock/tertiary/cate-202176811.png'
import iconC1688_202026303 from '../assets/pallet-warehouse-mock/tertiary/cate-202026303.png'
import iconC1688_202030502 from '../assets/pallet-warehouse-mock/tertiary/cate-202030502.png'
import iconC1688_202148341 from '../assets/pallet-warehouse-mock/tertiary/cate-202148341.png'
import iconC1688_202027105 from '../assets/pallet-warehouse-mock/tertiary/cate-202027105.png'
import iconC1688_202181901 from '../assets/pallet-warehouse-mock/tertiary/cate-202181901.png'
import iconC1688_124194001 from '../assets/pallet-warehouse-mock/tertiary/cate-124194001.png'
import iconC1688_124186004 from '../assets/pallet-warehouse-mock/tertiary/cate-124186004.png'
import iconC1688_1033215 from '../assets/pallet-warehouse-mock/tertiary/cate-1033215.png'
import iconC1688_3006 from '../assets/pallet-warehouse-mock/tertiary/cate-3006.png'
import iconC1688_201372917 from '../assets/pallet-warehouse-mock/tertiary/cate-201372917.png'
import iconC1688_202036103 from '../assets/pallet-warehouse-mock/tertiary/cate-202036103.png'
import iconC1688_201375322 from '../assets/pallet-warehouse-mock/tertiary/cate-201375322.png'
import iconC1688_201379515 from '../assets/pallet-warehouse-mock/tertiary/cate-201379515.png'
import iconC1688_201380823 from '../assets/pallet-warehouse-mock/tertiary/cate-201380823.png'
import iconC1688_202146145 from '../assets/pallet-warehouse-mock/tertiary/cate-202146145.png'
import iconC1688_202170501 from '../assets/pallet-warehouse-mock/tertiary/cate-202170501.png'
import iconC1688_202173904 from '../assets/pallet-warehouse-mock/tertiary/cate-202173904.png'
import iconC1688_1036662 from '../assets/pallet-warehouse-mock/tertiary/cate-1036662.png'
import iconC1688_1036666 from '../assets/pallet-warehouse-mock/tertiary/cate-1036666.png'
import iconC1688_1035286 from '../assets/pallet-warehouse-mock/tertiary/cate-1035286.png'
import iconC1688_124680002 from '../assets/pallet-warehouse-mock/tertiary/cate-124680002.png'
import iconC1688_1036665 from '../assets/pallet-warehouse-mock/tertiary/cate-1036665.png'
import iconC1688_1036668 from '../assets/pallet-warehouse-mock/tertiary/cate-1036668.png'
import iconC1688_1032245 from '../assets/pallet-warehouse-mock/tertiary/cate-1032245.png'
import iconC1688_1036739 from '../assets/pallet-warehouse-mock/tertiary/cate-1036739.png'
import iconC1688_1036661 from '../assets/pallet-warehouse-mock/tertiary/cate-1036661.png'
import iconC1688_1036667 from '../assets/pallet-warehouse-mock/tertiary/cate-1036667.png'
import iconC1688_1036664 from '../assets/pallet-warehouse-mock/tertiary/cate-1036664.png'
import iconC1688_1036660 from '../assets/pallet-warehouse-mock/tertiary/cate-1036660.png'
import iconC1688_1035285 from '../assets/pallet-warehouse-mock/tertiary/cate-1035285.png'
import iconC1688_1035284 from '../assets/pallet-warehouse-mock/tertiary/cate-1035284.png'
import iconC1688_1036740 from '../assets/pallet-warehouse-mock/tertiary/cate-1036740.png'
import iconC1688_1046809 from '../assets/pallet-warehouse-mock/tertiary/cate-1046809.png'
import iconC1688_124680003 from '../assets/pallet-warehouse-mock/tertiary/cate-124680003.png'
import iconC1688_1033192 from '../assets/pallet-warehouse-mock/tertiary/cate-1033192.png'
import iconC1688_1042513 from '../assets/pallet-warehouse-mock/tertiary/cate-1042513.png'
import iconC1688_1033191 from '../assets/pallet-warehouse-mock/tertiary/cate-1033191.png'
import iconC1688_1033187 from '../assets/pallet-warehouse-mock/tertiary/cate-1033187.png'
import iconC1688_202148960 from '../assets/pallet-warehouse-mock/tertiary/cate-202148960.png'
import iconC1688_202168609 from '../assets/pallet-warehouse-mock/tertiary/cate-202168609.png'
import iconC1688_202174403 from '../assets/pallet-warehouse-mock/tertiary/cate-202174403.png'
import iconC1688_202174605 from '../assets/pallet-warehouse-mock/tertiary/cate-202174605.png'
import iconC1688_202152648 from '../assets/pallet-warehouse-mock/tertiary/cate-202152648.png'
import iconC1688_1033211 from '../assets/pallet-warehouse-mock/tertiary/cate-1033211.png'
import iconC1688_124020009 from '../assets/pallet-warehouse-mock/tertiary/cate-124020009.png'
import iconC1688_124000013 from '../assets/pallet-warehouse-mock/tertiary/cate-124000013.png'
import iconC1688_124014014 from '../assets/pallet-warehouse-mock/tertiary/cate-124014014.png'
import iconC1688_201306234 from '../assets/pallet-warehouse-mock/tertiary/cate-201306234.png'
import iconC1688_124000014 from '../assets/pallet-warehouse-mock/tertiary/cate-124000014.png'
import iconC1688_124022011 from '../assets/pallet-warehouse-mock/tertiary/cate-124022011.png'
import iconC1688_124022012 from '../assets/pallet-warehouse-mock/tertiary/cate-124022012.png'
import iconC1688_124020008 from '../assets/pallet-warehouse-mock/tertiary/cate-124020008.png'
import iconC1688_202150725 from '../assets/pallet-warehouse-mock/tertiary/cate-202150725.png'
import iconC1688_124152005 from '../assets/pallet-warehouse-mock/tertiary/cate-124152005.png'
import iconC1688_124154005 from '../assets/pallet-warehouse-mock/tertiary/cate-124154005.png'
import iconC1688_124162001 from '../assets/pallet-warehouse-mock/tertiary/cate-124162001.png'
import iconC1688_124158003 from '../assets/pallet-warehouse-mock/tertiary/cate-124158003.png'
import iconC1688_1033210 from '../assets/pallet-warehouse-mock/tertiary/cate-1033210.png'
import iconC1688_201894801 from '../assets/pallet-warehouse-mock/tertiary/cate-201894801.png'
import iconC1688_1041390 from '../assets/pallet-warehouse-mock/tertiary/cate-1041390.png'
import iconC1688_1041392 from '../assets/pallet-warehouse-mock/tertiary/cate-1041392.png'
import iconC1688_1041391 from '../assets/pallet-warehouse-mock/tertiary/cate-1041391.png'
import iconC1688_10102 from '../assets/pallet-warehouse-mock/tertiary/cate-10102.png'
import iconC1688_3018 from '../assets/pallet-warehouse-mock/tertiary/cate-3018.png'
import iconC1688_201331806 from '../assets/pallet-warehouse-mock/tertiary/cate-201331806.png'
import iconC1688_201336902 from '../assets/pallet-warehouse-mock/tertiary/cate-201336902.png'
import iconC1688_201333002 from '../assets/pallet-warehouse-mock/tertiary/cate-201333002.png'
import iconC1688_201334603 from '../assets/pallet-warehouse-mock/tertiary/cate-201334603.png'
import iconC1688_202027004 from '../assets/pallet-warehouse-mock/tertiary/cate-202027004.png'
import iconC1688_201337901 from '../assets/pallet-warehouse-mock/tertiary/cate-201337901.png'
import iconC1688_202036303 from '../assets/pallet-warehouse-mock/tertiary/cate-202036303.png'
import iconC1688_201337801 from '../assets/pallet-warehouse-mock/tertiary/cate-201337801.png'
import iconC1688_201338001 from '../assets/pallet-warehouse-mock/tertiary/cate-201338001.png'
import iconC1688_124194002 from '../assets/pallet-warehouse-mock/tertiary/cate-124194002.png'
import iconC1688_124196001 from '../assets/pallet-warehouse-mock/tertiary/cate-124196001.png'
import iconC1688_1033209 from '../assets/pallet-warehouse-mock/tertiary/cate-1033209.png'
import iconC1688_124188003 from '../assets/pallet-warehouse-mock/tertiary/cate-124188003.png'
import iconC1688_1033171 from '../assets/pallet-warehouse-mock/tertiary/cate-1033171.png'
import iconC1688_1033172 from '../assets/pallet-warehouse-mock/tertiary/cate-1033172.png'
import iconC1688_1033169 from '../assets/pallet-warehouse-mock/tertiary/cate-1033169.png'
import iconC1688_1033173 from '../assets/pallet-warehouse-mock/tertiary/cate-1033173.png'
import iconC1688_1033170 from '../assets/pallet-warehouse-mock/tertiary/cate-1033170.png'
import iconC1688_1033185 from '../assets/pallet-warehouse-mock/tertiary/cate-1033185.png'
import iconC1688_1033184 from '../assets/pallet-warehouse-mock/tertiary/cate-1033184.png'
import iconC1688_1033183 from '../assets/pallet-warehouse-mock/tertiary/cate-1033183.png'
import iconC1688_1033182 from '../assets/pallet-warehouse-mock/tertiary/cate-1033182.png'
import iconC1688_1033188 from '../assets/pallet-warehouse-mock/tertiary/cate-1033188.png'
import iconC1688_1036822 from '../assets/pallet-warehouse-mock/tertiary/cate-1036822.png'
import iconC1688_3008 from '../assets/pallet-warehouse-mock/tertiary/cate-3008.png'
import iconC1688_1033186 from '../assets/pallet-warehouse-mock/tertiary/cate-1033186.png'
import iconC1688_3012 from '../assets/pallet-warehouse-mock/tertiary/cate-3012.png'
import iconC1688_1041279 from '../assets/pallet-warehouse-mock/tertiary/cate-1041279.png'
import iconC1688_1033936 from '../assets/pallet-warehouse-mock/tertiary/cate-1033936.png'
import iconC1688_1033178 from '../assets/pallet-warehouse-mock/tertiary/cate-1033178.png'
import iconC1688_1033180 from '../assets/pallet-warehouse-mock/tertiary/cate-1033180.png'
import iconC1688_1033177 from '../assets/pallet-warehouse-mock/tertiary/cate-1033177.png'
import iconC1688_1033179 from '../assets/pallet-warehouse-mock/tertiary/cate-1033179.png'
import iconC1688_1033174 from '../assets/pallet-warehouse-mock/tertiary/cate-1033174.png'
import iconC1688_1033176 from '../assets/pallet-warehouse-mock/tertiary/cate-1033176.png'
import iconC1688_1033175 from '../assets/pallet-warehouse-mock/tertiary/cate-1033175.png'
import iconC1688_3014 from '../assets/pallet-warehouse-mock/tertiary/cate-3014.png'
import iconC1688_1036246 from '../assets/pallet-warehouse-mock/tertiary/cate-1036246.png'
import iconC1688_1036234 from '../assets/pallet-warehouse-mock/tertiary/cate-1036234.png'
import iconC1688_1036236 from '../assets/pallet-warehouse-mock/tertiary/cate-1036236.png'
import iconC1688_1036247 from '../assets/pallet-warehouse-mock/tertiary/cate-1036247.png'
import iconC1688_1036248 from '../assets/pallet-warehouse-mock/tertiary/cate-1036248.png'
import iconC1688_1036235 from '../assets/pallet-warehouse-mock/tertiary/cate-1036235.png'
import iconC1688_1036245 from '../assets/pallet-warehouse-mock/tertiary/cate-1036245.png'
import iconC1688_1036240 from '../assets/pallet-warehouse-mock/tertiary/cate-1036240.png'
import iconC1688_1036243 from '../assets/pallet-warehouse-mock/tertiary/cate-1036243.png'
import iconC1688_1036244 from '../assets/pallet-warehouse-mock/tertiary/cate-1036244.png'
import iconC1688_1036241 from '../assets/pallet-warehouse-mock/tertiary/cate-1036241.png'
import iconC1688_1036242 from '../assets/pallet-warehouse-mock/tertiary/cate-1036242.png'
import iconC1688_1036239 from '../assets/pallet-warehouse-mock/tertiary/cate-1036239.png'
import iconC1688_1033231 from '../assets/pallet-warehouse-mock/tertiary/cate-1033231.png'
import iconC1688_124152002 from '../assets/pallet-warehouse-mock/tertiary/cate-124152002.png'
import iconC1688_124154002 from '../assets/pallet-warehouse-mock/tertiary/cate-124154002.png'
import iconC1688_1033218 from '../assets/pallet-warehouse-mock/tertiary/cate-1033218.png'
import iconC1688_1033233 from '../assets/pallet-warehouse-mock/tertiary/cate-1033233.png'
import iconC1688_1033234 from '../assets/pallet-warehouse-mock/tertiary/cate-1033234.png'
import iconC1688_202184201 from '../assets/pallet-warehouse-mock/tertiary/cate-202184201.png'
import iconC1688_1033232 from '../assets/pallet-warehouse-mock/tertiary/cate-1033232.png'
import iconC1688_1033235 from '../assets/pallet-warehouse-mock/tertiary/cate-1033235.png'
import iconC1688_1036659 from '../assets/pallet-warehouse-mock/tertiary/cate-1036659.png'
import iconC1688_124000012 from '../assets/pallet-warehouse-mock/tertiary/cate-124000012.png'
import iconC1688_1033214 from '../assets/pallet-warehouse-mock/tertiary/cate-1033214.png'
import iconC1688_124014013 from '../assets/pallet-warehouse-mock/tertiary/cate-124014013.png'
import iconC1688_202184001 from '../assets/pallet-warehouse-mock/tertiary/cate-202184001.png'
import iconC1688_124150003 from '../assets/pallet-warehouse-mock/tertiary/cate-124150003.png'
import iconC1688_124154006 from '../assets/pallet-warehouse-mock/tertiary/cate-124154006.png'
import iconC1688_124154007 from '../assets/pallet-warehouse-mock/tertiary/cate-124154007.png'
import iconC1688_1033216 from '../assets/pallet-warehouse-mock/tertiary/cate-1033216.png'
import iconC1688_125744002 from '../assets/pallet-warehouse-mock/tertiary/cate-125744002.png'
import iconC1688_124162003 from '../assets/pallet-warehouse-mock/tertiary/cate-124162003.png'
import iconC1688_124152007 from '../assets/pallet-warehouse-mock/tertiary/cate-124152007.png'
import iconC1688_124162002 from '../assets/pallet-warehouse-mock/tertiary/cate-124162002.png'
import iconC1688_201577117 from '../assets/pallet-warehouse-mock/tertiary/cate-201577117.png'
import iconC1688_124152006 from '../assets/pallet-warehouse-mock/tertiary/cate-124152006.png'
import iconC1688_1033230 from '../assets/pallet-warehouse-mock/tertiary/cate-1033230.png'
import iconC1688_1033228 from '../assets/pallet-warehouse-mock/tertiary/cate-1033228.png'
import iconC1688_1041403 from '../assets/pallet-warehouse-mock/tertiary/cate-1041403.png'
import iconC1688_1041283 from '../assets/pallet-warehouse-mock/tertiary/cate-1041283.png'
import iconC1688_1041284 from '../assets/pallet-warehouse-mock/tertiary/cate-1041284.png'
import iconC1688_3003 from '../assets/pallet-warehouse-mock/tertiary/cate-3003.png'
import iconC1688_3005 from '../assets/pallet-warehouse-mock/tertiary/cate-3005.png'
import iconC1688_201379817 from '../assets/pallet-warehouse-mock/tertiary/cate-201379817.png'
import iconC1688_201371825 from '../assets/pallet-warehouse-mock/tertiary/cate-201371825.png'
import iconC1688_201377317 from '../assets/pallet-warehouse-mock/tertiary/cate-201377317.png'
import iconC1688_201374123 from '../assets/pallet-warehouse-mock/tertiary/cate-201374123.png'
import iconC1688_201375018 from '../assets/pallet-warehouse-mock/tertiary/cate-201375018.png'
import iconC1688_201381514 from '../assets/pallet-warehouse-mock/tertiary/cate-201381514.png'
import iconC1688_201373021 from '../assets/pallet-warehouse-mock/tertiary/cate-201373021.png'
import iconC1688_201378117 from '../assets/pallet-warehouse-mock/tertiary/cate-201378117.png'
import iconC1688_201380909 from '../assets/pallet-warehouse-mock/tertiary/cate-201380909.png'
import iconC1688_201384222 from '../assets/pallet-warehouse-mock/tertiary/cate-201384222.png'
import iconC1688_201375623 from '../assets/pallet-warehouse-mock/tertiary/cate-201375623.png'
import iconC1688_1036220 from '../assets/pallet-warehouse-mock/tertiary/cate-1036220.png'
import iconC1688_1036219 from '../assets/pallet-warehouse-mock/tertiary/cate-1036219.png'
import iconC1688_1036223 from '../assets/pallet-warehouse-mock/tertiary/cate-1036223.png'
import iconC1688_1036221 from '../assets/pallet-warehouse-mock/tertiary/cate-1036221.png'
import iconC1688_1036216 from '../assets/pallet-warehouse-mock/tertiary/cate-1036216.png'
import iconC1688_1036217 from '../assets/pallet-warehouse-mock/tertiary/cate-1036217.png'
import iconC1688_1041383 from '../assets/pallet-warehouse-mock/tertiary/cate-1041383.png'
import iconC1688_1041381 from '../assets/pallet-warehouse-mock/tertiary/cate-1041381.png'
import iconC1688_1041379 from '../assets/pallet-warehouse-mock/tertiary/cate-1041379.png'
import iconC1688_1041271 from '../assets/pallet-warehouse-mock/tertiary/cate-1041271.png'
import iconC1688_1041270 from '../assets/pallet-warehouse-mock/tertiary/cate-1041270.png'
import iconC1688_1033204 from '../assets/pallet-warehouse-mock/tertiary/cate-1033204.png'
import iconC1688_3016 from '../assets/pallet-warehouse-mock/tertiary/cate-3016.png'
import iconC1688_1036658 from '../assets/pallet-warehouse-mock/tertiary/cate-1036658.png'
import iconC1688_1041394 from '../assets/pallet-warehouse-mock/tertiary/cate-1041394.png'
import iconC1688_1041395 from '../assets/pallet-warehouse-mock/tertiary/cate-1041395.png'
import iconC1688_1461 from '../assets/pallet-warehouse-mock/tertiary/cate-1461.png'
import iconC1688_1041374 from '../assets/pallet-warehouse-mock/tertiary/cate-1041374.png'
import iconC1688_1033206 from '../assets/pallet-warehouse-mock/tertiary/cate-1033206.png'
import iconC1688_1041386 from '../assets/pallet-warehouse-mock/tertiary/cate-1041386.png'
import iconC1688_1033181 from '../assets/pallet-warehouse-mock/tertiary/cate-1033181.png'
import iconC1688_1041387 from '../assets/pallet-warehouse-mock/tertiary/cate-1041387.png'
import iconC1688_1041388 from '../assets/pallet-warehouse-mock/tertiary/cate-1041388.png'
import iconC1688_1033207 from '../assets/pallet-warehouse-mock/tertiary/cate-1033207.png'
import iconC1688_1041278 from '../assets/pallet-warehouse-mock/tertiary/cate-1041278.png'
import iconC1688_1041273 from '../assets/pallet-warehouse-mock/tertiary/cate-1041273.png'
import iconC1688_1041275 from '../assets/pallet-warehouse-mock/tertiary/cate-1041275.png'
import iconC1688_1041397 from '../assets/pallet-warehouse-mock/tertiary/cate-1041397.png'
import iconC1688_1041400 from '../assets/pallet-warehouse-mock/tertiary/cate-1041400.png'
import iconC1688_1041398 from '../assets/pallet-warehouse-mock/tertiary/cate-1041398.png'
import iconC1688_10541 from '../assets/pallet-warehouse-mock/tertiary/cate-10541.png'
import iconC1688_10114 from '../assets/pallet-warehouse-mock/tertiary/cate-10114.png'
import iconC1688_127770004 from '../assets/pallet-warehouse-mock/tertiary/cate-127770004.png'
import iconC1688_1042667 from '../assets/pallet-warehouse-mock/tertiary/cate-1042667.png'
import iconC1688_202014901 from '../assets/pallet-warehouse-mock/tertiary/cate-202014901.png'
import iconC1688_202061109 from '../assets/pallet-warehouse-mock/tertiary/cate-202061109.png'
import iconC1688_202011905 from '../assets/pallet-warehouse-mock/tertiary/cate-202011905.png'
import iconC1688_202052815 from '../assets/pallet-warehouse-mock/tertiary/cate-202052815.png'
import iconC1688_202014802 from '../assets/pallet-warehouse-mock/tertiary/cate-202014802.png'
import iconC1688_202056913 from '../assets/pallet-warehouse-mock/tertiary/cate-202056913.png'
import iconC1688_202058904 from '../assets/pallet-warehouse-mock/tertiary/cate-202058904.png'
import iconC1688_202060019 from '../assets/pallet-warehouse-mock/tertiary/cate-202060019.png'
import iconC1688_202053812 from '../assets/pallet-warehouse-mock/tertiary/cate-202053812.png'
import iconC1688_125754003 from '../assets/pallet-warehouse-mock/tertiary/cate-125754003.png'
import iconC1688_127740007 from '../assets/pallet-warehouse-mock/tertiary/cate-127740007.png'
import iconC1688_202058808 from '../assets/pallet-warehouse-mock/tertiary/cate-202058808.png'
import iconC1688_202055905 from '../assets/pallet-warehouse-mock/tertiary/cate-202055905.png'
import iconC1688_202059213 from '../assets/pallet-warehouse-mock/tertiary/cate-202059213.png'
import iconC1688_202055210 from '../assets/pallet-warehouse-mock/tertiary/cate-202055210.png'
import iconC1688_202064009 from '../assets/pallet-warehouse-mock/tertiary/cate-202064009.png'
import iconC1688_202053915 from '../assets/pallet-warehouse-mock/tertiary/cate-202053915.png'
import iconC1688_202014602 from '../assets/pallet-warehouse-mock/tertiary/cate-202014602.png'
import iconC1688_202061608 from '../assets/pallet-warehouse-mock/tertiary/cate-202061608.png'
import iconC1688_202062209 from '../assets/pallet-warehouse-mock/tertiary/cate-202062209.png'
import iconC1688_202051808 from '../assets/pallet-warehouse-mock/tertiary/cate-202051808.png'
import iconC1688_202028118 from '../assets/pallet-warehouse-mock/tertiary/cate-202028118.png'
import iconC1688_202063705 from '../assets/pallet-warehouse-mock/tertiary/cate-202063705.png'
import iconC1688_202057614 from '../assets/pallet-warehouse-mock/tertiary/cate-202057614.png'
import iconC1688_202051613 from '../assets/pallet-warehouse-mock/tertiary/cate-202051613.png'
import iconC1688_202054308 from '../assets/pallet-warehouse-mock/tertiary/cate-202054308.png'
import iconC1688_1032359 from '../assets/pallet-warehouse-mock/tertiary/cate-1032359.png'
import iconC1688_202001802 from '../assets/pallet-warehouse-mock/tertiary/cate-202001802.png'
import iconC1688_202052004 from '../assets/pallet-warehouse-mock/tertiary/cate-202052004.png'
import iconC1688_202059812 from '../assets/pallet-warehouse-mock/tertiary/cate-202059812.png'
import iconC1688_1032361 from '../assets/pallet-warehouse-mock/tertiary/cate-1032361.png'
import iconC1688_202063012 from '../assets/pallet-warehouse-mock/tertiary/cate-202063012.png'
import iconC1688_202056509 from '../assets/pallet-warehouse-mock/tertiary/cate-202056509.png'
import iconC1688_1004 from '../assets/pallet-warehouse-mock/tertiary/cate-1004.png'
import iconC1688_202055611 from '../assets/pallet-warehouse-mock/tertiary/cate-202055611.png'
import iconC1688_202059214 from '../assets/pallet-warehouse-mock/tertiary/cate-202059214.png'
import iconC1688_1033689 from '../assets/pallet-warehouse-mock/tertiary/cate-1033689.png'
import iconC1688_1033690 from '../assets/pallet-warehouse-mock/tertiary/cate-1033690.png'
import iconC1688_1032304 from '../assets/pallet-warehouse-mock/tertiary/cate-1032304.png'
import iconC1688_202053614 from '../assets/pallet-warehouse-mock/tertiary/cate-202053614.png'
import iconC1688_202054814 from '../assets/pallet-warehouse-mock/tertiary/cate-202054814.png'
import iconC1688_202057207 from '../assets/pallet-warehouse-mock/tertiary/cate-202057207.png'
import iconC1688_202055812 from '../assets/pallet-warehouse-mock/tertiary/cate-202055812.png'
import iconC1688_202059709 from '../assets/pallet-warehouse-mock/tertiary/cate-202059709.png'
import iconC1688_1032360 from '../assets/pallet-warehouse-mock/tertiary/cate-1032360.png'
import iconC1688_202051308 from '../assets/pallet-warehouse-mock/tertiary/cate-202051308.png'
import iconC1688_202054111 from '../assets/pallet-warehouse-mock/tertiary/cate-202054111.png'
import iconC1688_202064010 from '../assets/pallet-warehouse-mock/tertiary/cate-202064010.png'
import iconC1688_202060913 from '../assets/pallet-warehouse-mock/tertiary/cate-202060913.png'
import iconC1688_202051612 from '../assets/pallet-warehouse-mock/tertiary/cate-202051612.png'
import iconC1688_202055211 from '../assets/pallet-warehouse-mock/tertiary/cate-202055211.png'
import iconC1688_202059215 from '../assets/pallet-warehouse-mock/tertiary/cate-202059215.png'
import iconC1688_202062808 from '../assets/pallet-warehouse-mock/tertiary/cate-202062808.png'

export const MOCK_CATEGORIES: { name: string; children: string[] }[] = [
  { name: '汽车用品', children: ['汽车内饰用品', '车身及附件', '外饰/改装/配件', '摩托车配附件', '车载电器', '车灯', '美容养护', '影音导航', '安全/应急/自驾', '座垫脚垫', '电动车', '汽车内饰改装', '汽车配件', '整车'] },
  { name: '汽摩及配件', children: ['发动系统', '电动车配件', '车用仪表', '电源、点火系统', '冷却系统', '行走系统', '制动系统', '传动系统', '转向系统', '库存汽摩配件', '电动车控制器', '摩托车', '商用车', '汽摩产品制造设备', '汽车维修设备', '专用汽车', '乘用车', '加油站设备', '汽摩及配件项目合作', '停车场设备', '汽摩及配件代理加盟', '二手汽车', 'LED车灯'] },
  { name: '五金工具', children: ['紧固件、连接件', '电动工具', '园林五金工具', '通用五金配件', '维护工具', '磨具磨料', '组合工具', '手动扳手', '手动工具', '工具耗材', '钳类工具', '泵', '仓储设备', '刀', '工具刷', '运输搬运设备', '手动螺丝刀', '阀门', '气焊、气割器材', '塑料加工', '钳工工具', '管道及配件', '工艺礼品五金', '钳工工作台', '模型、手板', '减速机、变速机', '库存五金、工具', '3D打印机', '模具标准件', '离合器', '防爆工具', '量仪', '刃具', '电子焊接工具', '办公文教五金', '制动器', '作业平台', '五金工具项目合作', '适老工具'] },
  { name: '办公文化', children: ['工艺品', '气氛、布置用品', '书写工具', '学习文具', '仿真园艺', '钥匙配饰', '纸品本册', '圣诞用品', '美术、书法、绘图用品', '办公收纳', '展示用品', '装订、胶粘、桌面用品', '节庆用品', '办公设备', '商务礼品', '婚庆用品', '手账', '乐器', '行政用品', '创意礼品', '工艺摆件', '办公用纸', '文化用品', '动漫/影视/明星周边', '财务用品', '宗教用品', '耗材', '书籍、出版物', '聚会/魔术/演出用品', '祭祀/殡葬用品', '教学模型、器材', '民间工艺品', '工艺品配件', '邮票/钱币/纪念币', '实验室用品', '古董/古玩/收藏', '学习类电子产品', '春节用品', '乐器配件', '西洋乐器', '民族乐器', 'MIDI乐器/电脑音乐'] },
  { name: '居家日用品', children: ['居家日用', '挡风、遮阳、防雨工具', '打火机及烟具', '保暖贴/怀炉/保暖用品', '酒店用品', '秤', 'USB新奇特'] },
  { name: '服饰配件、饰品', children: ['帽子/头巾', '手饰', '饰品配件', '发饰、头饰', '项饰', '围巾/丝巾/防晒衣', '眼镜及配件', '耳饰', '手套/袖套', '半成品饰品配件', '表', '腰带/腰链/腰封', '饰品挂饰', '儿童帽子/围巾/手套/配件', '衣饰', '服饰配件', '生活口罩、耳罩', '首饰套装', '儿童饰品', '珠宝饰品', '领部配件', '穿刺饰品', '饰品展示架', '围巾/帽子/手套 多件套', '服装展示道具', '脚饰脐饰及其他饰品', '佛珠/念珠', '饰品定制', '饰品保养鉴定', '天然半宝晶石饰品', '胸饰', '腰部饰品', '合成/人工珠宝玉石饰品', '服饰配件定制', '背饰', '古风饰品', '服饰项目合作'] },
  { name: '运动户外', children: ['山地、野营用品', '瑜伽/健身服', '垂钓用品', '健身器材用品', '户外服装', '按摩保健', '运动护具', '骑行服配', '骑行零件', '运动休闲服装', '游泳用品', '运动鞋', '棋牌、休闲运动', '足球用品', '瑜伽用品', '运动户外辅助用品', '羽毛球、网球用品', '涉水运动用品', '运动、武术、球服', '滑雪用品', '高尔夫用品', '游艺设施', '户外鞋', '户外眼镜', '篮球用品', '冰鞋、轮滑、滑板', '射击、射箭用品', '登山、攀岩、攀冰用品', '乒乓球用品', '场地铺设器材', '骑行整车', '裁判、计时、计步用具', '台球用品', '拳击、搏击运动', '其他球类用品', '排球用品', '田径用品', '击剑、武术用品', '棒垒球、曲棍球用品', '体操用品', '马术用品', '球类配套器材', '橄榄球、壁球、手球', '其他运动休闲用品', '舞蹈、戏剧用品', '运动装备加工定制', '极限运动用品', '运动服饰加工定制', '保龄球用品', '库存娱乐休闲产品', '库存体育运动产品', '体育运动项目合作'] },
  { name: '日用餐厨饮具', children: ['饮水用具', '餐具', '厨房工具', '烘焙用具', '锅、煲', '茶具', '咖啡具', '酒具', '厨用刀剪具', '烧烤用具'] },
  { name: '收纳清洁用具', children: ['收纳防尘', '家务清洁用具', '整理用具', '卫浴整理用具', '厨房整理', '衣物晾晒洗护用具'] },
  { name: '家装建材', children: ['简易家具', '商业、办公家具', '水暖五金', '家具五金、配件', '客厅家具', '门窗五金', '锁具', '卧室家具', '卫浴洁具', '厨卫五金', '餐厅家具', '儿童家具', '功能材料', '休闲、户外家具', '门、窗', '地板', '管件', '景观工程', '装饰线板', '木质材料', '建筑用粘合剂', '顶篷材料', '背景墙', '瓷砖', '石材石料', '书房家具', '管道系统', '梯类', '其他家装建材', '吊顶材料', '定制家具', '成套家具', '其他类型家具', '建筑项目合作', '装修及工程'] },
  { name: '家用电器', children: ['个护电器', '厨房电器', '两季电器', '生活电器', '影音电器', '保健电器', '大家电', '母婴电器', '家用医疗电器（器械）', '智能家居系统', '家用电器加工', '家电项目合作'] },
  { name: '数码、电脑', children: ['手机配件', '数码配件', '摄影摄像及配件', '智能设备', '数码产品', '电脑外设产品', '苹果专用配件', '电脑硬件及配件', '网络设备', '手机饰品', '平板电脑配件', '手机通讯', '电脑整机', '笔记本电脑配件', '直播设备及配件', 'AR / VR 头显设备配件', '库存/二手电脑', '电脑项目合作'] },
  { name: '家纺家饰', children: ['居家布艺', '地毯地垫', '套件类', '枕芯类', '被芯类', '毛巾、面巾', '窗帘门帘及配件', '毯类', '贴饰', '功能毛巾', '装饰框架', '钟', '装饰画、挂画', '浴巾、浴袍、浴裙、沙滩巾', '婴童家纺', '床垫床褥', '一次性巾类', '创意摆件', '夏凉品类', '酒店布草', '壁饰', '创意类毛巾', '婚庆家纺', '床上用品加工定制', '窗帘加工定制', '其他床上用品', '毛巾、巾类加工定制', '中巾', '家居软饰加工定制', '家居用品项目合作'] },
  { name: '箱包皮具', children: ['女士包袋', '双肩背包', '化妆箱包', '旅行包、旅行袋', '运动包', '钱包', '箱包配件', '男士包袋', '旅行箱', '功能小包', '学生书包', '电脑包包', '儿童休闲箱包', '手机包', '数码包', '军迷包具', '艺术类箱包', '时尚口红包', '月子帽、妈咪包', '其他袋', '背包床、床中床', '其他箱', '痛包', '智能骑行箱', '其他包'] },
  { name: '个护/家清', children: ['纸品湿巾', '口腔清洁护理', '美发产品', '身体清洁', '假发', '身体护理', '成人/女性护理', '衣物清洁护理', '除臭芳香用品', '厨卫清洁剂', '个护家清加工', '驱虫防蚊灭鼠杀虫用品', '家居清洁护理', '消毒抑菌用品', '地板清洁护理', '男性护理'] },
  { name: '美容护肤/彩妆', children: ['美妆工具', '美甲产品', '面部护理', '面部彩妆', '眼部彩妆', '面膜、面膜粉', '香水', '唇部彩妆', '面部精华', '唇部护理', '眼部护理', '精油芳疗', '美容仪器', '专业线护肤', '男士护肤', '美妆日化加工', '外用液体敷料（医疗器械）', '纹绣用品', '美容代理加盟', '身体彩绘'] },
  { name: '玩具', children: ['益智、科教玩具', '公仔、玩偶、娃娃', '新奇特玩具', '运动、休闲、传统玩具', '电动/遥控玩具', '模型玩具', '童车、背带', '过家家玩具', '婴儿玩具', '电子/发光玩具', '毛绒/布艺公仔玩具', '玩具配件', '充气玩具', '积木拼插类玩具', '娃娃及娃娃配件', '儿童音乐玩具', '其他类玩具', '玩具加工定制', '库存玩具', '玩具项目合作', '正版动漫形象'] },
  { name: '宠物及园艺', children: ['猫狗用品', '宠物服饰、配饰', '猫/狗美容清洁用品', '园林资材', '水族世界', '花盆、花瓶', '小宠及用品', '猫/狗主粮', '其他宠物用品', '猫/狗零食', '宠物保健品', '宠物智能设备', '林业及园林业副产品', '宠物医药', '盆栽、盆景', '园林植物', '种子、种苗及种球', '花卉', '宠物活体'] },
  { name: '灯饰照明', children: ['灯具灯饰', '台灯夜灯', '室外照明灯具', '照明电筒', 'LED灯串', '无主灯照明', '专门用途灯具', '灯具配附件', '独立光源', '商业照明', 'LED驱动与控制', 'LED封装器件', 'LED显示屏', '白炽灯', '指示灯具', '气体放电灯', 'LED广告标识', 'LED照明模组', '冷光源', 'LED背光源', '其他照明工业', '其他LED', '电光源材料', 'OLED', '库存照明器材', 'LED生产及检测设备', 'LED原料与辅料', 'LED配套服务', '照明器材项目合作', 'LED外延及芯片'] },
  { name: '电工电气', children: ['电池', '电源', '插座', '电线、电缆', '开关', '充电器', '低压电器', '电热设备', '电动机', '绝缘材料', '充电桩', '插头', '配电输电设备', '发电机、发电机组', '工控系统及装备', '变压器', '通信线缆', '变频器', '库存电工电气产品', '电工电气辅材', '电力金具', '高压电器', '变送器', '电工电器成套设备', '工业机器人', '中高压电力产品', '主令电器', '电工电气项目合作', '电磁铁', '阀用电磁铁（新）', '变阻器'] },
  { name: '安全、防护', children: ['手部防护', '交通安全设施', '足部防护', '呼吸防护', '安防监控设备', '工业及商用清洁', '安全网', '消防设备', '听力防护', '救生器材', '防静电产品', '报警器', '身体防护', '头部防护', '家居智能', '自然灾害防护', '坠落防护', '智能卡', '楼宇对讲设备', '防盗报警设备', '门禁考勤器材及系统', '气体检测仪', '安全标识', '安全检查设备', '面部防护', '眼部防护', '交通控制管理设备', '防身护具', '防爆器材', '室内安全检测', '防雷电设备', '监控传输设备', '其他安全防护设备', '洗眼器', '智能交通', '工业加湿器', '信息安全产品', '其他作业保护', '生物识别技术设备', '软梯、逃生梯', '监控记录设备', '交通检测设备', '安全防护产品项目合作', '库存、二手安防产品'] },
  { name: '新能源', children: ['光伏产品及核心组件', '储能系统', '光伏零配件', '太阳能应用', '太阳能发电系统', '风电产品', '太阳能设备', '光伏组件原材料', '水力能源', '光伏配套设备', '氢能源'] },
]

export const PENDING_CATEGORY = '待分目录'

// 居家日用品二级已按 1688 分类收敛为 7 项；旧二级名不得由商品数据再派生回目录树
const REMOVED_HOME_SUBCATEGORIES = new Set(['收纳用品', '清洁用具', '厨房日用'])

// 旧一级类目名 → 基线新名：读取时收敛，不改商品库内 category 字符串
export const CATALOG_CATEGORY_ALIASES: Readonly<Record<string, string>> = {
  '五金、工具': '五金工具',
  '办公、文化': '办公文化',
}

export const canonicalCatalogCategory = (raw?: string | null): string => {
  const name = (raw || '').trim()
  return CATALOG_CATEGORY_ALIASES[name] || name
}

export const isCatalogBaselineCategory = (raw?: string | null): boolean => {
  const name = canonicalCatalogCategory(raw)
  return !!name && MOCK_CATEGORIES.some(group => group.name === name)
}

/** 库内原一级类目 → 收敛后一级类目：空值、已下线类目、未知类目一律落「待分目录」 */
export const resolveCatalogCategory = (raw?: string | null): string => {
  const canonical = canonicalCatalogCategory(raw)
  return isCatalogBaselineCategory(canonical) ? canonical : PENDING_CATEGORY
}

// 三级类目目录（flyout 图标网格唯一来源）：家具沿用 mock 商品三级；汽车内饰用品对照 1688 汽车用品三级类目建设
export const MOCK_TERTIARY_CATALOG: Record<string, { name: string; icon: string }[]> = {
  电竞家具: [
    { name: '电竞床架', icon: '🎮' }, { name: '电竞桌', icon: '🖥️' }
  ],
  汽车内饰用品: [
    { name: '其他汽车内饰用品', icon: iconOtherInterior }, { name: '车载手机支架', icon: iconPhoneMount }, { name: '车用置物袋/置物箱', icon: iconStorageBag }, { name: '车用香水香薰', icon: iconPerfume }, { name: '遮阳挡', icon: iconSunShade }, { name: '头枕', icon: iconHeadrest },
    { name: '汽车摆件', icon: iconOrnament }, { name: '车挂', icon: iconHanging }, { name: '车用钥匙包', icon: iconKeyCase }, { name: '方向盘套', icon: iconWheelCover }, { name: '腰靠', icon: iconLumbarSupport }, { name: '车用水杯架/饮料架', icon: iconCupHolder },
    { name: '临时停车牌', icon: iconParkingPlate }, { name: '车载充气床', icon: iconInflatableBed }, { name: '安全带护肩', icon: iconBeltPad }, { name: '防滑垫', icon: iconAntiSlipMat }, { name: '车用窗帘', icon: iconCurtain }, { name: '迎宾踏板、脚踏板', icon: iconPedal },
    { name: '扶手箱垫', icon: iconArmrestPad }, { name: '手刹套/档把套/套饰套装', icon: iconGearCover }, { name: '车用眼镜夹/票据夹', icon: iconGlassesClip }, { name: '扶手箱', icon: iconArmrestBox }, { name: '车用纸巾盒/套', icon: iconTissueBox }, { name: '车用烟灰缸', icon: iconAshtray },
    { name: '车载桌板', icon: iconTableBoard }, { name: '车用炭类吸附品', icon: iconCharcoal }, { name: '方向盘助力器', icon: iconWheelBooster }, { name: '车载避光垫', icon: iconDashMat }, { name: '椅背防踢垫', icon: iconKickPad }, { name: '香水座', icon: iconPerfumeSeat },
    { name: '车用温度计', icon: iconThermometer }, { name: '遮阳板后视', icon: iconVisorMirror }, { name: '静电棒/钥匙', icon: iconStaticStick }, { name: 'CD包/夹/袋', icon: iconCdCase }, { name: '车用指南针/地图', icon: iconCompass }
  ],
  车身及附件: [
    { name: '其他车身及附件', icon: iconBodyOther }, { name: '驾驶室及配件', icon: iconBodyCab }, { name: '车牌架/牌照托', icon: iconBodyPlateFrame }, { name: '玻璃升降器', icon: iconBodyWindowLifter }, { name: '汽车喇叭/高音头', icon: iconBodyHorn }, { name: '气门嘴', icon: iconBodyValve },
    { name: '车镜', icon: iconBodyMirror }, { name: '雨刮器', icon: iconBodyWiper }, { name: '排气管', icon: iconBodyExhaustPipe }, { name: '扶手、把手、拉手', icon: iconBodyHandle }, { name: '车用密封条', icon: iconBodySealStrip }, { name: '中网', icon: iconBodyGrille },
    { name: '车用天线', icon: iconBodyAntenna }, { name: '轴承', icon: iconBodyBearing }, { name: '行李架', icon: iconBodyLuggageRack }, { name: '座椅及附件', icon: iconBodySeat }, { name: '保险杠', icon: iconBodyBumper }, { name: '汽车消声器', icon: iconBodyMuffler },
    { name: '车底防护板/发动机挡板', icon: iconBodyUnderGuard }, { name: '倒车镜/后视镜总成', icon: iconBodySideMirror }, { name: '汽车电瓶/蓄电池', icon: iconBodyBattery }, { name: '叶子板', icon: iconBodyFender }, { name: '冲压件、挤压件', icon: iconBodyStamping }, { name: '车门', icon: iconBodyDoor },
    { name: '汽车玻璃', icon: iconBodyGlass }, { name: '安全气囊', icon: iconBodyAirbag }, { name: '车壳', icon: iconBodyShell }
  ],
  '外饰/改装/配件': [
    { name: '其他汽车改装件', icon: iconExtOther }, { name: '汽车车衣', icon: iconExtCarCover }, { name: '车身贴', icon: iconExtBodySticker }, { name: '其他汽车外饰用品', icon: iconExtOrnament }, { name: '防撞胶条/防刮条', icon: iconExtBumperStrip }, { name: '汽车遮雪挡', icon: iconExtSnowShade },
    { name: '轮毂盖', icon: iconExtWheelCap }, { name: '大视野后视辅助镜', icon: iconExtBlindMirror }, { name: '大包围', icon: iconExtBodyKit }, { name: '挡泥板', icon: iconExtMudFlap }, { name: '定风翼', icon: iconExtSpoiler }, { name: '晴雨挡', icon: iconExtRainGuard },
    { name: '汽车膜', icon: iconExtWindowFilm }, { name: '备胎罩', icon: iconExtTireCover }, { name: '车窗饰条', icon: iconExtWindowTrim }, { name: '汽车车标', icon: iconExtLogo }, { name: '油箱盖', icon: iconExtFuelCap }, { name: '扰流板', icon: iconExtDisturber },
    { name: '安定器', icon: iconExtStabilizer }, { name: '门腕', icon: iconExtDoorHandle }, { name: '汽车防虫网', icon: iconExtInsectNet }, { name: '汽车吸音棉', icon: iconExtSoundCotton }, { name: '轮眉', icon: iconExtWheelArch }, { name: '汽车改色膜', icon: iconExtWrapFilm },
    { name: '灯眉', icon: iconExtLightBrow }, { name: '灯框', icon: iconExtLightFrame }, { name: '后视镜防雨贴', icon: iconExtMirrorFilm }, { name: '汽车漆面保护膜', icon: iconExtPaintFilm }, { name: '汽车大灯保护膜', icon: iconExtHeadlightFilm }, { name: '天窗及配件', icon: iconExtSunroof },
    { name: '刹车卡钳罩', icon: iconExtCaliperCover }, { name: '车载自行车架', icon: iconExtBikeRack }, { name: '冷光片', icon: iconExtElSheet }
  ],
  摩托车配附件: [
    { name: '摩托车用品与附件', icon: iconMotoBag }, { name: '摩托车通用件', icon: iconMotoParts }, { name: '摩托车/电动车安全头盔', icon: iconMotoHelmet }, { name: '摩托车安全用品', icon: iconMotoProtect }, { name: '摩托车头盔耳机', icon: iconMotoIntercom }, { name: '摩托车尾箱', icon: iconMotoTailBox },
    { name: '摩托车后视镜', icon: iconMotoMirror }, { name: '摩托车头盔配件', icon: iconMotoVisor }, { name: '摩托车发动机及配件', icon: iconMotoEngine }, { name: '摩托车坐垫', icon: iconMotoSeat }, { name: '摩托车把套', icon: iconMotoGrip }, { name: '摩托车前挡风', icon: iconMotoWindshield },
    { name: '摩托车排气管', icon: iconMotoExhaust }, { name: '摩托车电器与仪表', icon: iconMotoMeter }, { name: '摩托车脚踏板', icon: iconMotoFootboard }, { name: '摩托车头盔饰配', icon: iconMotoDecal }, { name: '摩托车传动系统零件', icon: iconMotoTransmission }, { name: '摩托车操纵系统零件', icon: iconMotoLever },
    { name: '摩托车挡泥板', icon: iconMotoFender }, { name: '摩托车保险杠', icon: iconMotoBumper }, { name: '摩托车车架', icon: iconMotoFrame }, { name: '摩托车钥匙', icon: iconMotoKey }, { name: '摩托车牌照框', icon: iconMotoPlate }, { name: '摩托车车锁', icon: iconMotoLock },
    { name: '摩托车化油器', icon: iconMotoCarburetor }, { name: '摩托车行走系统零件', icon: iconMotoWheelPart }, { name: '摩托车尾翼', icon: iconMotoTailWing }, { name: '摩托车轮毂', icon: iconMotoWheel }, { name: '摩托车头盔防雾膜', icon: iconMotoAntifog }, { name: '摩托车儿童座椅', icon: iconMotoChildSeat }
  ],
  车载电器: [
    { name: '车载充电器', icon: iconElecCharger }, { name: '行车记录仪', icon: iconElecDvr }, { name: 'GPS/导航仪', icon: iconElecGps }, { name: '车载播放器/MP3', icon: iconElecPlayer }, { name: '车载显示屏/抬头显示', icon: iconElecHud }, { name: '倒车雷达/影像', icon: iconElecReverse },
    { name: '车载喇叭', icon: iconElecSpeaker }, { name: '车载低音炮', icon: iconElecSubwoofer }, { name: '车载功放', icon: iconElecAmplifier }, { name: '车载空气净化器', icon: iconElecPurifier }, { name: '车载加湿器', icon: iconElecHumidifier }, { name: '车载冰箱', icon: iconElecFridge },
    { name: '车载吸尘器', icon: iconElecVacuum }, { name: '车载逆变器', icon: iconElecInverter }, { name: '车载OBD诊断仪', icon: iconElecObd }, { name: '车载电视天线', icon: iconElecAntenna }, { name: '车载对讲机', icon: iconElecIntercom }, { name: '其他车载电器', icon: iconElecOther }
  ],
  车灯: [
    { name: '大灯总成', icon: iconLightHeadlight }, { name: '尾灯总成', icon: iconLightTail }, { name: '雾灯', icon: iconLightFog }, { name: '日间行车灯', icon: iconLightDrl }, { name: '转向灯', icon: iconLightTurn }, { name: '刹车灯', icon: iconLightBrake },
    { name: '倒车灯', icon: iconLightReverse }, { name: '牌照灯', icon: iconLightPlate }, { name: '室内灯', icon: iconLightDome }, { name: '阅读灯', icon: iconLightReading }, { name: '后备箱灯', icon: iconLightTrunk }, { name: '车门迎宾灯', icon: iconLightWelcome },
    { name: '灯条/越野灯', icon: iconLightBar }, { name: '大灯罩/清洗器', icon: iconLightLens }, { name: '汽车灯泡', icon: iconLightBulb }, { name: '其他车灯', icon: iconLightOther }
  ],
  美容养护: [
    { name: '洗车水枪', icon: iconCareGun }, { name: '洗车海绵', icon: iconCareSponge }, { name: '洗车毛巾', icon: iconCareTowel }, { name: '汽车玻璃水', icon: iconCareWasher }, { name: '车蜡', icon: iconCareWax }, { name: '釉/封釉/镀膜', icon: iconCareCoating },
    { name: '内饰清洁剂', icon: iconCareInteriorCleaner }, { name: '轮胎清洁剂', icon: iconCareTireCleaner }, { name: '发动机清洁剂', icon: iconCareEngineCleaner }, { name: '玻璃清洁剂', icon: iconCareGlassCleaner }, { name: '多功能泡沫清洁剂', icon: iconCareFoam }, { name: '空调清洁剂', icon: iconCareAcCleaner },
    { name: '除味剂/空气清新', icon: iconCareOdor }, { name: '抛光机', icon: iconCarePolisher }, { name: '打蜡机', icon: iconCareWaxMachine }, { name: '轮胎光亮剂', icon: iconCareTireShine }, { name: '除锈剂', icon: iconCareRust }, { name: '其他美容养护', icon: iconCareOther }
  ],
  影音导航: [
    { name: '车载导航机', icon: iconAvNav }, { name: '中控大屏', icon: iconAvScreen }, { name: '液晶仪表', icon: iconAvCluster }, { name: '主机', icon: iconAvHeadunit }, { name: '车载音箱套装', icon: iconAvSpeakerSet }, { name: '功放', icon: iconAvAmp },
    { name: '音频处理器/DSP', icon: iconAvDsp }, { name: '低音炮箱体', icon: iconAvSubBox }, { name: '音响安装配件', icon: iconAvInstall }, { name: '导航地图/升级', icon: iconAvMap }, { name: '倒车影像显示器', icon: iconAvMonitor }, { name: '360全景影像', icon: iconAv360 },
    { name: '行车记录仪云镜', icon: iconAvCloudMirror }, { name: '其他影音导航', icon: iconAvOther }
  ],
  '安全/应急/自驾': [
    { name: '灭火器', icon: iconSafetyExtinguisher }, { name: '三角警示牌', icon: iconSafetyTriangle }, { name: '反光背心', icon: iconSafetyVest }, { name: '安全锤', icon: iconSafetyHammer }, { name: '拖车绳', icon: iconSafetyTowRope }, { name: '搭火线', icon: iconSafetyCable },
    { name: '补胎工具', icon: iconSafetyTireTool }, { name: '便携充气泵', icon: iconSafetyPump }, { name: '备胎', icon: iconSafetySpare }, { name: '应急启动电源', icon: iconSafetyJumpStarter }, { name: '车载急救包', icon: iconSafetyFirstaid }, { name: '绝缘阻燃胶带', icon: iconSafetyTape },
    { name: '防滑链', icon: iconSafetyChain }, { name: '车顶行李箱', icon: iconSafetyRoofBox }, { name: '旅行水箱', icon: iconSafetyWaterTank }, { name: '车载雨伞', icon: iconSafetyUmbrella }, { name: '逃生装置', icon: iconSafetyEscape }, { name: '其他安全/应急/自驾', icon: iconSafetyOther }
  ],
  座垫脚垫: [
    { name: '全包围脚垫', icon: iconCushionFullMat }, { name: '后备箱垫', icon: iconCushionTrunkMat }, { name: '单片脚垫', icon: iconCushionSingleMat }, { name: '座垫', icon: iconCushionCushion }, { name: '座套', icon: iconCushionCover }, { name: '按摩垫', icon: iconCushionMassage },
    { name: '夏季凉垫', icon: iconCushionSummer }, { name: '冬季暖垫', icon: iconCushionWinter }, { name: '皮质座套', icon: iconCushionLeather }, { name: '布艺座套', icon: iconCushionFabric }, { name: '脚垫皮质套装', icon: iconCushionLeatherSet }, { name: '丝圈脚垫', icon: iconCushionSilkLoop },
    { name: '橡胶脚垫', icon: iconCushionRubber }, { name: '后备箱收纳箱', icon: iconCushionTrunkBox }, { name: '儿童座椅垫', icon: iconCushionKids }, { name: '其他座垫脚垫', icon: iconCushionOther }
  ],
  电动车: [
    { name: '电动自行车', icon: iconEvBicycle }, { name: '电动摩托车', icon: iconEvMotorcycle }, { name: '电动三轮车', icon: iconEvTricycle }, { name: '电动平衡车', icon: iconEvBalance }, { name: '电动滑板车', icon: iconEvSkateboard }, { name: '老年代步车', icon: iconEvMobility },
    { name: '电动观光车', icon: iconEvSightseeing }, { name: '电动巡逻车', icon: iconEvPatrol }, { name: '电动车电池', icon: iconEvBattery }, { name: '电动车电机', icon: iconEvMotor }, { name: '电动车控制器', icon: iconEvController }, { name: '电动车充电器', icon: iconEvCharger },
    { name: '电动车轮胎', icon: iconEvTire }, { name: '电动车锁', icon: iconEvLock }, { name: '电动车车架', icon: iconEvFrame }, { name: '其他电动车', icon: iconEvOther }
  ],
  汽车内饰改装: [
    { name: '内饰氛围灯', icon: iconRefitAmbient }, { name: '改装座椅', icon: iconRefitSeat }, { name: '内饰贴膜', icon: iconRefitWrap }, { name: '碳纤维内饰件', icon: iconRefitCarbon }, { name: '踏板套装', icon: iconRefitPedal }, { name: '油门加速器', icon: iconRefitThrottle },
    { name: '排气尾喉', icon: iconRefitExhaustTip }, { name: '隔音棉', icon: iconRefitSoundproof }, { name: '地板革', icon: iconRefitFloorLeather }, { name: '顶棚布料', icon: iconRefitCeiling }, { name: '门板包皮', icon: iconRefitDoorLeather }, { name: '仪表台改装', icon: iconRefitDash },
    { name: '档把改装', icon: iconRefitKnob }, { name: '手刹改装', icon: iconRefitHandbrake }, { name: '方向盘改装', icon: iconRefitWheel }, { name: '其他内饰改装', icon: iconRefitOther }
  ],
  汽车配件: [
    { name: '发动机总成', icon: iconPartEngine }, { name: '气缸体', icon: iconPartBlock }, { name: '气缸盖', icon: iconPartHead }, { name: '曲轴', icon: iconPartCrankshaft }, { name: '凸轮轴', icon: iconPartCamshaft }, { name: '活塞', icon: iconPartPiston },
    { name: '正时皮带/链条', icon: iconPartTiming }, { name: '水泵', icon: iconPartWaterPump }, { name: '机油泵', icon: iconPartOilPump }, { name: '涡轮增压器', icon: iconPartTurbo }, { name: '中冷器', icon: iconPartIntercooler }, { name: '散热器/水箱', icon: iconPartRadiator },
    { name: '冷却风扇', icon: iconPartFan }, { name: '离合器套件', icon: iconPartClutch }, { name: '变速箱总成', icon: iconPartGearbox }, { name: '传动轴', icon: iconPartDriveshaft }, { name: '半轴', icon: iconPartAxle }, { name: '万向节', icon: iconPartJoint },
    { name: '刹车片', icon: iconPartBrakePad }, { name: '刹车盘', icon: iconPartBrakeDisc }, { name: '刹车卡钳', icon: iconPartCaliper }, { name: '减震器', icon: iconPartShock }, { name: '悬挂摆臂', icon: iconPartArm }, { name: '其他汽车配件', icon: iconPartOther }
  ],
  整车: [
    { name: '汽油轿车', icon: iconVehicleGasoline }, { name: '柴油轿车', icon: iconVehicleDiesel }, { name: '新能源轿车', icon: iconVehicleEv }, { name: 'SUV', icon: iconVehicleSuv }, { name: 'MPV', icon: iconVehicleMpv }, { name: '皮卡', icon: iconVehiclePickup },
    { name: '微型货车', icon: iconVehicleMiniTruck }, { name: '轻型货车', icon: iconVehicleLightTruck }, { name: '重型货车', icon: iconVehicleTruck }, { name: '客车', icon: iconVehicleBus }, { name: '特种车辆', icon: iconVehicleSpecial }, { name: '其他整车', icon: iconVehicleOther }
  ],
  发动系统: [
    { name: '油泵、油嘴', icon: iconQmOilPump }, { name: '其他发动系统', icon: iconQmEngineOther }, { name: '化油器', icon: iconMotoCarburetor }, { name: '增压器', icon: iconPartTurbo }, { name: '空气滤清器', icon: iconQmAirFilter }, { name: '气缸及部件', icon: iconQmCylinder },
    { name: '机油滤清器', icon: iconQmOilFilter }, { name: '柴油滤清器', icon: iconQmDieselFilter }, { name: '气门及部件', icon: iconQmValveParts }, { name: '起动机及配件', icon: iconQmStarter }, { name: '发动机总成', icon: iconPartEngine }, { name: '曲轴、凸轮轴', icon: iconPartCrankshaft },
    { name: '三元催化器', icon: iconQmCatalyst }, { name: '涨紧轮', icon: iconQmTensioner }, { name: '进气总管', icon: iconQmIntakePipe }, { name: '空调滤清器', icon: iconQmCabinFilter }, { name: '油管', icon: iconQmOilLine }, { name: '进气歧管', icon: iconQmIntakeManifold }
  ],
  电动车配件: [
    { name: '电动车电池', icon: iconEvBattery }, { name: '电动车电机', icon: iconEvMotor }, { name: '电动车控制器', icon: iconEvController }, { name: '电动车充电器', icon: iconEvCharger }, { name: '电动车轮胎', icon: iconEvTire }, { name: '电动车锁', icon: iconEvLock },
    { name: '电动车车架', icon: iconEvFrame }, { name: '转把/刹把', icon: iconQmEvGrip }, { name: '电动车仪表', icon: iconQmEvMeter }, { name: '电动车轮毂', icon: iconMotoWheel }
  ],
  车用仪表: [
    { name: '组合仪表总成', icon: iconQmCluster }, { name: '车速里程表', icon: iconQmSpeedometer }, { name: '转速表', icon: iconQmTachometer }, { name: '燃油表', icon: iconQmFuelGauge }, { name: '水温表', icon: iconQmTempGauge }, { name: '机油压力表', icon: iconQmOilGauge },
    { name: '电压表', icon: iconQmVoltGauge }, { name: '其他车用仪表', icon: iconQmMeterOther }
  ],
  '电源、点火系统': [
    { name: '蓄电池', icon: iconBodyBattery }, { name: '发电机', icon: iconQmAlternator }, { name: '点火线圈', icon: iconQmIgnitionCoil }, { name: '火花塞', icon: iconQmSparkPlug }, { name: '电热塞', icon: iconQmGlowPlug }, { name: '点火模块', icon: iconQmIgnitionModule },
    { name: '分电器', icon: iconQmDistributor }, { name: '其他电源、点火', icon: iconQmPowerOther }
  ],
  冷却系统: [
    { name: '散热器/水箱', icon: iconPartRadiator }, { name: '冷却风扇', icon: iconPartFan }, { name: '水泵', icon: iconPartWaterPump }, { name: '节温器', icon: iconQmThermostat }, { name: '散热器水管', icon: iconQmRadiatorHose }, { name: '膨胀箱/副水箱', icon: iconQmExpansionTank },
    { name: '中冷器', icon: iconPartIntercooler }, { name: '其他冷却系统', icon: iconQmCoolingOther }
  ],
  行走系统: [
    { name: '减震器', icon: iconPartShock }, { name: '悬挂摆臂', icon: iconPartArm }, { name: '半轴', icon: iconPartAxle }, { name: '万向节', icon: iconPartJoint }, { name: '轮毂', icon: iconQmWheelHub }, { name: '轮胎', icon: iconEvTire },
    { name: '轮辋/轮圈', icon: iconMotoWheel }, { name: '平衡杆/稳定杆', icon: iconQmSwayBar }, { name: '球头', icon: iconQmBallJoint }, { name: '其他行走系统', icon: iconQmRunningOther }
  ],
  制动系统: [
    { name: '刹车片', icon: iconPartBrakePad }, { name: '刹车盘', icon: iconPartBrakeDisc }, { name: '刹车卡钳', icon: iconPartCaliper }, { name: '制动总泵', icon: iconQmBrakeMaster }, { name: '制动分泵', icon: iconQmBrakeWheel }, { name: '刹车油管/软管', icon: iconQmBrakeHose },
    { name: 'ABS 总成', icon: iconQmAbs }, { name: '驻车制动总成', icon: iconQmParkingBrake }, { name: '刹车助力器', icon: iconQmBrakeBooster }, { name: '其他制动系统', icon: iconQmBrakeOther }
  ],
  传动系统: [
    { name: '离合器套件', icon: iconPartClutch }, { name: '变速箱总成', icon: iconPartGearbox }, { name: '传动轴', icon: iconPartDriveshaft }, { name: '等速万向节', icon: iconQmCvJoint }, { name: '飞轮', icon: iconQmFlywheel }, { name: '换挡线/杆', icon: iconQmShiftCable },
    { name: '液力变矩器', icon: iconQmTorqueConverter }, { name: '同步器', icon: iconQmSynchronizer }, { name: '链条/皮带', icon: iconQmChainBelt }, { name: '其他传动系统', icon: iconQmTransOther }
  ],
  转向系统: [
    { name: '转向机总成', icon: iconQmSteeringRack }, { name: '方向盘', icon: iconRefitWheel }, { name: '拉杆/球头', icon: iconQmTieRod }, { name: '转向柱', icon: iconQmSteeringColumn }, { name: '转向助力泵', icon: iconQmSteeringPump }, { name: '转向减震器', icon: iconQmSteeringDamper },
    { name: '转向节/羊角', icon: iconQmKnuckle }, { name: '其他转向系统', icon: iconQmSteeringOther }
  ],
  库存汽摩配件: [
    { name: '库存发动机件', icon: iconPartEngine }, { name: '库存底盘件', icon: iconPartArm }, { name: '库存电器件', icon: iconElecOther }, { name: '库存车身件', icon: iconBodyOther }, { name: '库存摩托车件', icon: iconMotoParts }, { name: '其他库存汽摩', icon: iconPartOther }
  ],
  电动车控制器: [
    { name: '电动车主控', icon: iconEvController }, { name: '无刷控制器', icon: iconQmCtrlBrushless }, { name: '有刷控制器', icon: iconQmCtrlBrushed }, { name: '控制器线束', icon: iconQmCtrlHarness }, { name: '控制器外壳/散热', icon: iconQmCtrlHeatsink }, { name: '其他电动车控制器', icon: iconQmCtrlOther }
  ],
  摩托车: [
    { name: '摩托车整车', icon: iconQmMotoWhole }, { name: '摩托车发动机', icon: iconMotoEngine }, { name: '摩托车车架', icon: iconMotoFrame }, { name: '摩托车轮毂', icon: iconMotoWheel }, { name: '摩托车车身件', icon: iconMotoFender }, { name: '摩托车电器与仪表', icon: iconMotoMeter },
    { name: '摩托车排气系统', icon: iconMotoExhaust }, { name: '摩托车传动系统', icon: iconMotoTransmission }, { name: '摩托车操纵系统', icon: iconMotoLever }, { name: '其他摩托车', icon: iconMotoParts }
  ],
  商用车: [
    { name: '货车', icon: iconVehicleTruck }, { name: '轻型货车', icon: iconVehicleLightTruck }, { name: '微型货车', icon: iconVehicleMiniTruck }, { name: '客车', icon: iconVehicleBus }, { name: '大巴/教练车', icon: iconQmCoach }, { name: '半挂车', icon: iconQmSemitrailer },
    { name: '自卸车', icon: iconQmDumpTruck }, { name: '其他商用车', icon: iconVehicleOther }
  ],
  汽摩产品制造设备: [
    { name: '装配线设备', icon: iconQmMfgLine }, { name: '机械加工设备', icon: iconQmMfgMachine }, { name: '焊接设备', icon: iconQmMfgWeld }, { name: '涂装设备', icon: iconQmMfgPaint }, { name: '检测设备', icon: iconQmMfgTest }, { name: '模具夹具', icon: iconQmMfgMold },
    { name: '轮胎制造设备', icon: iconQmMfgTire }, { name: '其他制造设备', icon: iconQmMfgOther }
  ],
  汽车维修设备: [
    { name: '举升机', icon: iconQmRepairLift }, { name: '车轮平衡机', icon: iconQmRepairBalancer }, { name: '扒胎机', icon: iconQmRepairChanger }, { name: '四轮定位仪', icon: iconQmRepairAligner }, { name: '诊断扫描仪', icon: iconElecObd }, { name: '钣金修复设备', icon: iconQmRepairBody },
    { name: '喷漆烤漆房', icon: iconQmRepairPaintBooth }, { name: '保养工具', icon: iconQmRepairTools }, { name: '千斤顶/吊机', icon: iconQmRepairJack }, { name: '其他维修设备', icon: iconQmRepairOther }
  ],
  专用汽车: [
    { name: '特种车辆', icon: iconVehicleSpecial }, { name: '消防车', icon: iconQmSpecialFire }, { name: '救护车', icon: iconQmSpecialAmbulance }, { name: '警车', icon: iconQmSpecialPolice }, { name: '工程车', icon: iconQmSpecialEngineering }, { name: '环卫车', icon: iconQmSpecialSanitation },
    { name: '冷藏车', icon: iconQmSpecialRefrigerated }, { name: '其他专用汽车', icon: iconQmSpecialOther }
  ],
  乘用车: [
    { name: '汽油轿车', icon: iconVehicleGasoline }, { name: '柴油轿车', icon: iconVehicleDiesel }, { name: '新能源轿车', icon: iconVehicleEv }, { name: 'SUV', icon: iconVehicleSuv }, { name: 'MPV', icon: iconVehicleMpv }, { name: '皮卡', icon: iconVehiclePickup },
    { name: '跑车/轿跑', icon: iconQmPassengerCoupe }, { name: '其他乘用车', icon: iconVehicleOther }
  ],
  加油站设备: [
    { name: '加油机', icon: iconQmFuelDispenser }, { name: '储油罐', icon: iconQmFuelTank }, { name: '输油泵', icon: iconQmFuelPump }, { name: '加油枪', icon: iconQmFuelNozzle }, { name: '液位仪', icon: iconQmFuelGaugeLevel }, { name: '油气回收装置', icon: iconQmFuelVapor },
    { name: '加油站标识', icon: iconQmFuelSign }, { name: '其他加油站设备', icon: iconQmFuelOther }
  ],
  汽摩及配件项目合作: [
    { name: '项目合作', icon: iconQmCoopProject }, { name: '技术转让', icon: iconQmCoopTech }, { name: '合资合作', icon: iconQmCoopJoint }, { name: '其他项目合作', icon: iconQmCoopOther }
  ],
  停车场设备: [
    { name: '道闸/栏杆机', icon: iconQmParkBarrier }, { name: '车位锁', icon: iconQmParkLock }, { name: '停车引导系统', icon: iconQmParkGuide }, { name: '充电桩', icon: iconQmParkCharger }, { name: '车棚/膜结构', icon: iconQmParkShade }, { name: '道路标线/标识', icon: iconQmParkMark },
    { name: '监控摄像', icon: iconQmParkCamera }, { name: '其他停车场设备', icon: iconQmParkOther }
  ],
  汽摩及配件代理加盟: [
    { name: '代理加盟', icon: iconQmAgent }, { name: '区域代理', icon: iconQmAgentRegion }, { name: '独家代理', icon: iconQmAgentExclusive }, { name: '其他代理加盟', icon: iconQmAgentOther }
  ],
  二手汽车: [
    { name: '二手乘用车', icon: iconVehicleGasoline }, { name: '二手SUV', icon: iconVehicleSuv }, { name: '二手MPV', icon: iconVehicleMpv }, { name: '二手货车', icon: iconVehicleTruck }, { name: '二手摩托车', icon: iconQmMotoWhole }, { name: '其他二手汽车', icon: iconVehicleOther }
  ],
  LED车灯: [
    { name: 'LED大灯', icon: iconLightHeadlight }, { name: 'LED尾灯', icon: iconLightTail }, { name: 'LED雾灯', icon: iconLightFog }, { name: 'LED日行灯', icon: iconLightDrl }, { name: 'LED转向灯', icon: iconLightTurn }, { name: 'LED工作灯', icon: iconLightBar },
    { name: 'LED室内灯', icon: iconLightDome }, { name: 'LED灯泡', icon: iconLightBulb }
  ],
  居家日用: [
    { name: '其他居家日用', icon: iconHomeOther }, { name: '冰箱贴', icon: iconHomeFridgeMagnet }, { name: '针线、别针、缝纫', icon: iconHomeSewing }, { name: '其他一次性用品', icon: iconHomeDisposableOther }, { name: '护眼罩', icon: iconHomeEyeMask }, { name: '一次性内裤', icon: iconHomeDisposableUnderwear },
    { name: '扇子', icon: iconHomeFan }, { name: '家用剪刀', icon: iconHomeScissors }, { name: '鞋套、鞋刷、鞋用品', icon: iconHomeShoeBrush }, { name: '一次性床单', icon: iconHomeDisposableSheet }, { name: '家用梯', icon: iconHomeLadder }, { name: '防打鼾用品', icon: iconHomeAntiSnore },
    { name: '防烫、防高温手套', icon: iconHomeOvenGloves }, { name: '吸奶器', icon: iconHomeBreastPump }, { name: '一次性鞋套', icon: iconHomeShoeCovers }, { name: '迷你手持扇', icon: iconHomeHandheldFan }, { name: '冰垫', icon: iconHomeIcePad }, { name: '温度计、水温计', icon: iconThermometer }
  ],
  '挡风、遮阳、防雨工具': [
    { name: '雨伞', icon: iconSafetyUmbrella }, { name: '雨衣', icon: iconHomeRaincoat }, { name: '遮阳伞/太阳伞', icon: iconHomeSunUmbrella }, { name: '挡风板', icon: iconHomeWindshieldBoard }, { name: '雨棚/帐篷', icon: iconHomeCanopy }, { name: '伞配件', icon: iconHomeUmbrellaParts },
    { name: '防雨罩', icon: iconHomeRainCover }, { name: '其他挡风遮阳防雨', icon: iconHomeRainOther }
  ],
  打火机及烟具: [
    { name: '打火机', icon: iconHomeLighter }, { name: '烟盒', icon: iconHomeCigaretteCase }, { name: '烟嘴/过滤器', icon: iconHomeCigaretteHolder }, { name: '烟灰缸', icon: iconAshtray }, { name: '喷枪打火机', icon: iconHomeTorchLighter }, { name: '打火石/配件', icon: iconHomeFlint },
    { name: '戒烟用品', icon: iconHomeQuitSmoking }, { name: '其他烟具', icon: iconHomeSmokeOther }
  ],
  酒店用品: [
    { name: '一次性洗漱套装', icon: iconHomeHotelAmenity }, { name: '酒店拖鞋', icon: iconHomeHotelSlippers }, { name: '酒店床品套件', icon: iconHomeHotelBedding }, { name: '毛巾/浴巾', icon: iconCareTowel }, { name: '洗漱杯/用品', icon: iconHomeHotelCup }, { name: '酒店标识/牌', icon: iconHomeHotelSign },
    { name: '客房电器', icon: iconHomeHotelAppliance }, { name: '其他酒店用品', icon: iconHomeHotelOther }
  ],
  秤: [
    { name: '厨房秤', icon: iconHomeKitchenScale }, { name: '体重秤/健康秤', icon: iconHomeBodyScale }, { name: '行李秤', icon: iconHomeLuggageScale }, { name: '珠宝秤/口袋秤', icon: iconHomePocketScale }, { name: '台秤/案秤', icon: iconHomePlatformScale }, { name: '吊秤/钩秤', icon: iconHomeHangingScale },
    { name: '地磅/平台秤', icon: iconHomeFloorScale }, { name: '其他秤', icon: iconHomeScaleOther }
  ],
  '保暖贴/怀炉/保暖用品': [
    { name: '暖宝宝/暖贴', icon: iconHomeHeatPatch }, { name: '热水袋', icon: iconHomeHotWaterBag }, { name: '怀炉/催化剂', icon: iconHomeHandStove }, { name: '暖手宝/充电暖手', icon: iconHomeHandWarmer }, { name: '电热毯/暖垫', icon: iconHomeElectricBlanket }, { name: '保暖手套/耳罩', icon: iconHomeWarmEarmuff },
    { name: '暖脚宝/鞋垫', icon: iconHomeFootWarmer }, { name: '其他保暖用品', icon: iconHomeWarmOther }
  ],
  USB新奇特: [
    { name: 'USB风扇', icon: iconHomeUsbFan }, { name: 'USB加湿器', icon: iconHomeUsbHumidifier }, { name: 'USB暖手/暖杯垫', icon: iconHomeUsbCoaster }, { name: 'USB小夜灯', icon: iconHomeUsbNightLight }, { name: 'USB吸尘器', icon: iconHomeUsbVacuum }, { name: 'USB按摩器', icon: iconHomeUsbMassager },
    { name: 'USB冰箱/制冷杯', icon: iconHomeUsbCooler }, { name: '其他USB新奇特', icon: iconHomeUsbOther }
  ],
  '紧固件、连接件': [
    { name: '螺钉', icon: iconHwScrew }, { name: '螺母', icon: iconHwNut }, { name: '螺栓', icon: iconHwBolt }, { name: '垫圈', icon: iconHwWasher }, { name: '铆钉', icon: iconHwRivet }, { name: '销及键', icon: iconHwPinKey },
    { name: '其他紧固件、连接件', icon: iconHwFastenerOther }, { name: '螺柱', icon: iconHwStandoff }, { name: '组合件及连接副', icon: iconHwComboConnect }, { name: '卡簧、挡圈', icon: iconHwCirclip }, { name: '广告钉', icon: iconHwAdNail }
  ],
  电动工具: [
    { name: '电动工具配件', icon: iconHwPowerAccessory }, { name: '手电钻', icon: iconHwDrill }, { name: '电动螺丝刀、起子机', icon: iconHwElectricScrewdriver }, { name: '电动吹风机', icon: iconHwBlower }, { name: '电动角磨机', icon: iconHwGrinder }, { name: '热风枪', icon: iconHwHeatGun }
  ],
  园林五金工具: [
    { name: '园林剪', icon: iconHwGardenScissors }, { name: '修枝剪/锯', icon: iconHwPruningSaw }, { name: '浇灌工具', icon: iconHwWatering }, { name: '园林喷雾器', icon: iconHwGardenSprayer }, { name: '割草机配件', icon: iconHwMowerParts }, { name: '温室配件', icon: iconHwGreenhouse },
    { name: '园林手工具', icon: iconHwGardenHand }, { name: '其他园林五金', icon: iconHwMisc }
  ],
  通用五金配件: [
    { name: '五金球/台阶', icon: iconHwBall }, { name: '手柄/手轮', icon: iconHwHandle }, { name: '挂钩/吊环', icon: iconHwHook }, { name: '扣具/卡扣', icon: iconHwBuckle }, { name: '链条/链圈', icon: iconHwChain }, { name: '脚轮/万向轮', icon: iconHwCaster },
    { name: '梯子/踏步', icon: iconHwStepLadder }, { name: '其他通用五金', icon: iconHwMisc }
  ],
  维护工具: [
    { name: '黄油枪', icon: iconHwGreaseGun }, { name: '油枪/注油器', icon: iconHwOilGun }, { name: '维修组套', icon: iconHwRepairKit }, { name: '拉拔器', icon: iconHwPuller }, { name: '丝锥板牙组套', icon: iconHwTapDie }, { name: '检测镜', icon: iconHwInspectMirror },
    { name: '维护工具套装', icon: iconHwMaintenanceSet }, { name: '其他维护工具', icon: iconHwMisc }
  ],
  磨具磨料: [
    { name: '砂轮', icon: iconHwGrindingWheel }, { name: '切割片/切片', icon: iconHwCuttingDisc }, { name: '砂纸/砂布', icon: iconHwSandpaper }, { name: '磨料带', icon: iconHwAbrasiveBelt }, { name: '百叶轮/页轮', icon: iconHwFlapDisc }, { name: '抛光轮/抛光机', icon: iconHwPolishWheel },
    { name: '金刚石工具', icon: iconHwDiamondTools }, { name: '其他磨具磨料', icon: iconHwMisc }
  ],
  组合工具: [
    { name: '家用工具套装', icon: iconHwToolSetHome }, { name: '汽修工具套装', icon: iconHwToolSetAuto }, { name: '套筒扳手套装', icon: iconHwSocketSet }, { name: '螺丝刀套装', icon: iconHwScrewdriverSet }, { name: '钳子套装', icon: iconHwPlierSet }, { name: '扳手套装', icon: iconHwWrenchSet },
    { name: '工具箱/包', icon: iconHwToolbox }, { name: '其他组合工具', icon: iconHwMisc }
  ],
  手动扳手: [
    { name: '活动扳手', icon: iconHwWrenchAdjustable }, { name: '双头扳手', icon: iconHwWrenchDouble }, { name: '套筒扳手', icon: iconHwWrenchSocket }, { name: '扭力扳手', icon: iconHwWrenchTorque }, { name: '内六角扳手', icon: iconHwWrenchHex }, { name: '管子扳手', icon: iconHwWrenchPipe },
    { name: '专用扳手', icon: iconHwWrenchSpecial }, { name: '其他手动扳手', icon: iconHwMisc }
  ],
  手动工具: [
    { name: '锤子', icon: iconHwHammer }, { name: '斧子', icon: iconHwAxe }, { name: '螺丝刀', icon: iconHwScrewdriver }, { name: '锉刀/凿刨', icon: iconHwFile }, { name: '锯/手锯', icon: iconHwHandsaw }, { name: '凿子/刨刀', icon: iconHwChisel },
    { name: '专用手工具', icon: iconHwHandSpecial }, { name: '其他手动工具', icon: iconHwMisc }
  ],
  工具耗材: [
    { name: '钻头', icon: iconHwDrillBit }, { name: '锯片', icon: iconHwCuttingDisc }, { name: '磨头/磨针', icon: iconHwGrindingHead }, { name: '刀片', icon: iconHwCutterBlade }, { name: '丝锥/板牙', icon: iconHwTapDie }, { name: '碳刷', icon: iconHwCarbonBrush },
    { name: '雕刻针', icon: iconHwEngravingBit }, { name: '其他工具耗材', icon: iconHwMisc }
  ],
  钳类工具: [
    { name: '钢丝钳', icon: iconHwPlierWire }, { name: '尖嘴钳', icon: iconHwPlierNeedle }, { name: '斜口钳', icon: iconHwPlierDiagonal }, { name: '扁嘴钳', icon: iconHwPlierFlat }, { name: '大力钳', icon: iconHwPlierLock }, { name: '管钳', icon: iconHwPlierPipe },
    { name: '卡簧钳', icon: iconHwPlierCirclip }, { name: '其他钳类工具', icon: iconHwMisc }
  ],
  泵: [
    { name: '离心泵', icon: iconHwPumpCentrifugal }, { name: '自吸泵', icon: iconHwPumpSelfPriming }, { name: '潜水泵', icon: iconHwPumpSubmersible }, { name: '齿轮泵', icon: iconHwPumpGear }, { name: '隔膜泵', icon: iconHwPumpDiaphragm }, { name: '真空泵', icon: iconHwPumpVacuum },
    { name: '磁力泵', icon: iconHwPumpMagnetic }, { name: '其他泵', icon: iconHwMisc }
  ],
  仓储设备: [
    { name: '仓储货架', icon: iconHwRack }, { name: '置物架', icon: iconHwShelf }, { name: '工具柜/工具车', icon: iconHwToolCabinet }, { name: '工作台', icon: iconHwStorageBench }, { name: '收纳箱/零件盒', icon: iconHomeStorageBox }, { name: '托盘/栈板', icon: iconHwPallet },
    { name: '堆垛架', icon: iconHwStackingRack }, { name: '其他仓储设备', icon: iconHwMisc }
  ],
  刀: [
    { name: '厨刀/菜刀', icon: iconHomeKnifeSet }, { name: '水果刀', icon: iconHwKnifeFruit }, { name: '折叠刀/口袋刀', icon: iconHwKnifePocket }, { name: '美工刀/裁纸刀', icon: iconHwKnifeUtility }, { name: '剪刀', icon: iconHomeScissors }, { name: '修剪刀', icon: iconHwKnifePruning },
    { name: '工艺刀', icon: iconHwKnifeCraft }, { name: '其他刀', icon: iconHwMisc }
  ],
  工具刷: [
    { name: '油漆刷/滚筒', icon: iconHwBrushPaint }, { name: '钢丝刷', icon: iconHwBrushWire }, { name: '清洁刷', icon: iconHwBrushClean }, { name: '除尘刷', icon: iconHwBrushDust }, { name: '细节刷', icon: iconHwBrushDetail }, { name: '刷套/刷组', icon: iconHwBrushSet },
    { name: '滚筒架/配件', icon: iconHwBrushRoller }, { name: '其他工具刷', icon: iconHwMisc }
  ],
  运输搬运设备: [
    { name: '手推车', icon: iconHwHandTruck }, { name: '平板车', icon: iconHwPlatformTruck }, { name: '叉车', icon: iconHwForklift }, { name: '液压搬运车', icon: iconHwHydraulicTruck }, { name: '拖车', icon: iconHwCart }, { name: '起重葫芦/吊机', icon: iconHwHoist },
    { name: '升降平台', icon: iconHwPlatformScissor }, { name: '其他运输搬运', icon: iconHwMisc }
  ],
  手动螺丝刀: [
    { name: '十字螺丝刀', icon: iconHwSdPhillips }, { name: '一字螺丝刀', icon: iconHwSdFlat }, { name: '精密螺丝刀套', icon: iconHwSdPrecision }, { name: '棘轮螺丝刀', icon: iconHwSdRatchet }, { name: '绝缘螺丝刀', icon: iconHwSdInsulated }, { name: '多用螺丝刀', icon: iconHwSdMulti },
    { name: '螺丝刀批头', icon: iconHwSdBits }, { name: '其他手动螺丝刀', icon: iconHwMisc }
  ],
  阀门: [
    { name: '球阀', icon: iconHwValveBall }, { name: '闸阀', icon: iconHwValveGate }, { name: '截止阀', icon: iconHwValveStop }, { name: '止回阀', icon: iconHwValveCheck }, { name: '蝶阀', icon: iconHwValveButterfly }, { name: '安全阀', icon: iconHwValveSafety },
    { name: '电磁阀', icon: iconHwValveSolenoid }, { name: '其他阀门', icon: iconHwMisc }
  ],
  '气焊、气割器材': [
    { name: '电焊机', icon: iconHwWelderElectric }, { name: '气焊机', icon: iconHwWelderGas }, { name: '等离子切割机', icon: iconHwPlasmaCutter }, { name: '焊枪/割炬', icon: iconHwWeldingTorch }, { name: '焊帽/面罩', icon: iconHwWeldingMask }, { name: '焊条/焊丝', icon: iconHwWeldingRod },
    { name: '减压器/表', icon: iconHwGasRegulator }, { name: '其他气焊气割', icon: iconHwMisc }
  ],
  塑料加工: [
    { name: '塑料焊枪', icon: iconHwPlasticWelder }, { name: '塑料挤出机', icon: iconHwPlasticExtruder }, { name: '注塑机', icon: iconHwInjectionMachine }, { name: '吹塑机', icon: iconHwBlowMolding }, { name: '塑料破碎机', icon: iconHwPlasticCrusher }, { name: '塑料混合机', icon: iconHwPlasticMixer },
    { name: '热成型机', icon: iconHwThermoforming }, { name: '其他塑料加工', icon: iconHwMisc }
  ],
  钳工工具: [
    { name: '台虎钳', icon: iconHwBenchVise }, { name: '钳工锉', icon: iconHwBenchFile }, { name: '刮刀', icon: iconHwScraper }, { name: '划针', icon: iconHwScribe }, { name: '台钻配件', icon: iconHwBenchDrillParts }, { name: '划线工具', icon: iconHwLayoutTool },
    { name: '钳工套组', icon: iconHwBenchSet }, { name: '其他钳工工具', icon: iconHwMisc }
  ],
  管道及配件: [
    { name: '钢管/无缝管', icon: iconHwPipeSteel }, { name: 'PVC管/PPR管', icon: iconHwPipePvc }, { name: '管件/弯头', icon: iconHwPipeFitting }, { name: '法兰', icon: iconHwFlange }, { name: '软管编织管', icon: iconHwHose }, { name: '快速接头', icon: iconHwQuickConnector },
    { name: '管夹/管卡', icon: iconHwPipeClamp }, { name: '其他管道配件', icon: iconHwMisc }
  ],
  工艺礼品五金: [
    { name: '金属钥匙扣', icon: iconHwKeychain }, { name: '金属徽章', icon: iconHwBadge }, { name: '金属书签', icon: iconHwBookmark }, { name: '五金饰品配件', icon: iconHwJewelryParts }, { name: '金属摆件', icon: iconHwOrnament }, { name: '纪念币/章', icon: iconHwCoin },
    { name: '工艺五金配件', icon: iconHwCraftParts }, { name: '其他工艺礼品', icon: iconHwMisc }
  ],
  钳工工作台: [
    { name: '重型工作台', icon: iconHwBenchstationHeavy }, { name: '防静电工作台', icon: iconHwBenchstationAntistatic }, { name: '工具工作台', icon: iconHwBenchstationTool }, { name: '检测工作台', icon: iconHwBenchstationInspect }, { name: '焊接工作台', icon: iconHwBenchstationWeld }, { name: '工作台配件', icon: iconHwBenchstationParts },
    { name: '定制工作台', icon: iconHwBenchstationCustom }, { name: '其他工作台', icon: iconHwMisc }
  ],
  '模型、手板': [
    { name: '3D打印手板', icon: iconHwModel3d }, { name: 'CNC加工手板', icon: iconHwModelCnc }, { name: '硅胶模型', icon: iconHwModelSilicone }, { name: '外观模型', icon: iconHwModelAppearance }, { name: '结构模型', icon: iconHwModelStructural }, { name: '夹具模型', icon: iconHwModelFixture },
    { name: '模型材料', icon: iconHwModelMaterial }, { name: '其他模型手板', icon: iconHwMisc }
  ],
  '减速机、变速机': [
    { name: '齿轮减速机', icon: iconHwGearboxGear }, { name: '蜗轮减速机', icon: iconHwGearboxWorm }, { name: '摆线减速机', icon: iconHwGearboxCycloid }, { name: '行星减速机', icon: iconHwGearboxPlanetary }, { name: '谐波减速机', icon: iconHwGearboxHarmonic }, { name: '变速机/变速箱', icon: iconHwGearboxBox },
    { name: '减速机配件', icon: iconHwGearboxParts }, { name: '其他减速机', icon: iconHwMisc }
  ],
  '库存五金、工具': [
    { name: '库存紧固件', icon: iconHwScrew }, { name: '库存手工具', icon: iconHwHammer }, { name: '库存电动工具', icon: iconHwDrill }, { name: '库存量具', icon: iconHwCaliper }, { name: '库存磨料', icon: iconHwGrindingWheel }, { name: '库存建筑五金', icon: iconHwPipeClamp },
    { name: '库存通用五金', icon: iconHwCaster }, { name: '其他库存五金', icon: iconHwMisc }
  ],
  '3D打印机': [
    { name: 'FDM 3D打印机', icon: iconHw3dFdm }, { name: '光固化3D打印机', icon: iconHw3dResin }, { name: '工业3D打印机', icon: iconHw3dIndustrial }, { name: '3D打印机配件', icon: iconHw3dParts }, { name: '3D打印耗材', icon: iconHw3dConsumable }, { name: '3D扫描仪', icon: iconHw3dScanner },
    { name: '3D打印服务', icon: iconHwMisc }, { name: '其他3D打印', icon: iconHwMisc }
  ],
  模具标准件: [
    { name: '导柱/导套', icon: iconHwMoldGuide }, { name: '顶针/司筒', icon: iconHwMoldEjector }, { name: '唧嘴/浇口套', icon: iconHwMoldBushing }, { name: '模具弹簧', icon: iconHwMoldSpring }, { name: '定位环/块', icon: iconHwMoldLocating }, { name: '冷却配件', icon: iconHwMoldCooling },
    { name: '模具镶件', icon: iconHwMoldInsert }, { name: '其他模具标准件', icon: iconHwMisc }
  ],
  离合器: [
    { name: '电磁离合器', icon: iconHwClutchEm }, { name: '磁粉离合器', icon: iconHwClutchPowder }, { name: '摩擦离合器', icon: iconHwClutchFriction }, { name: '液压离合器', icon: iconHwClutchHydraulic }, { name: '气动离合器', icon: iconHwClutchPneumatic }, { name: '离合器片/盘', icon: iconHwClutchDisc },
    { name: '离合器轴承', icon: iconHwClutchBearing }, { name: '其他离合器', icon: iconHwMisc }
  ],
  防爆工具: [
    { name: '防爆扳手', icon: iconHwWrenchAdjustable }, { name: '防爆锤子', icon: iconHwHammer }, { name: '防爆钳子', icon: iconHwPlierWire }, { name: '防爆螺丝刀', icon: iconHwScrewdriver }, { name: '防爆工具套装', icon: iconHwToolSetHome }, { name: '铜合金工具', icon: iconHwCopperTool },
    { name: '防爆容器', icon: iconHwExpContainer }, { name: '其他防爆工具', icon: iconHwMisc }
  ],
  量仪: [
    { name: '卡尺', icon: iconHwCaliper }, { name: '千分尺', icon: iconHwMicrometer }, { name: '百分表', icon: iconHwDialIndicator }, { name: '高度规', icon: iconHwHeightGauge }, { name: '角尺/角度仪', icon: iconHwAngleRuler }, { name: '粗糙度仪', icon: iconHwRoughness },
    { name: '量仪套装', icon: iconHwMeasureSet }, { name: '其他量仪', icon: iconHwMisc }
  ],
  刃具: [
    { name: '硬质合金刀具', icon: iconHwCutterCarbide }, { name: '高速钢刀具', icon: iconHwCutterHss }, { name: '可转位刀具', icon: iconHwCutterIndexable }, { name: '铰刀', icon: iconHwReamer }, { name: '镗刀', icon: iconHwBoring }, { name: '铣刀', icon: iconHwMilling },
    { name: '螺纹刀具', icon: iconHwTapDie }, { name: '其他刃具', icon: iconHwMisc }
  ],
  电子焊接工具: [
    { name: '电烙铁/焊台', icon: iconHwSolderIron }, { name: '焊锡丝/条', icon: iconHwSolderWire }, { name: '助焊剂', icon: iconHwFlux }, { name: '拆焊工具', icon: iconHwDesolder }, { name: 'SMD返修台', icon: iconHwReworkStation }, { name: '热熔胶枪', icon: iconHwGlueGun },
    { name: '焊接配件', icon: iconHwSolderParts }, { name: '其他焊接工具', icon: iconHwMisc }
  ],
  办公文教五金: [
    { name: '教学工具套装', icon: iconHwToolSetHome }, { name: '教学模型', icon: iconHwTeachingModel }, { name: '办公五金配件', icon: iconHwOfficeParts }, { name: '展板/白板配件', icon: iconHwWhiteboardParts }, { name: '文件柜锁', icon: iconHwCabinetLock }, { name: '桌台五金', icon: iconHwDeskHardware },
    { name: '会议室五金', icon: iconHwMeetingHardware }, { name: '其他办公文教', icon: iconHwMisc }
  ],
  制动器: [
    { name: '电磁制动器', icon: iconHwBrakeEm }, { name: '磁粉制动器', icon: iconHwBrakePowder }, { name: '气动制动器', icon: iconHwBrakePneumatic }, { name: '液压制动器', icon: iconHwBrakeHydraulic }, { name: '制动盘/鼓', icon: iconPartBrakeDisc }, { name: '制动片/蹄', icon: iconPartBrakePad },
    { name: '制动电机', icon: iconHwBrakeMotor }, { name: '其他制动器', icon: iconHwMisc }
  ],
  作业平台: [
    { name: '剪叉式作业平台', icon: iconHwPlatformScissor }, { name: '铝合金作业平台', icon: iconHwPlatformAlu }, { name: '高空作业车', icon: iconHwPlatformVehicle }, { name: '脚手架', icon: iconHwScaffold }, { name: '折叠作业平台', icon: iconHwPlatformFolding }, { name: '绝缘作业平台', icon: iconHwPlatformInsulated },
    { name: '作业平台配件', icon: iconHwPlatformParts }, { name: '其他作业平台', icon: iconHwMisc }
  ],
  五金工具项目合作: [
    { name: '项目合作', icon: iconQmCoopProject }, { name: '技术合作', icon: iconQmCoopTech }, { name: '合资合作', icon: iconQmCoopJoint }, { name: '其他项目合作', icon: iconQmCoopOther }
  ],
  适老工具: [
    { name: '适老手推车', icon: iconHwHandTruck }, { name: '扶手/栏杆', icon: iconHwElderGrabBar }, { name: '放大阅读工具', icon: iconHwElderMagnifier }, { name: '适老防滑用品', icon: iconAntiSlipMat }, { name: '易操作工具', icon: iconHwScrewdriver }, { name: '适老量具', icon: iconHwCaliper },
    { name: '适老工具套装', icon: iconHwMisc }, { name: '其他适老工具', icon: iconHwMisc }
  ],
  工艺品: [
    { name: '树脂工艺品', icon: iconOfficeResinCraft }, { name: '金属工艺品', icon: iconOfficeMetalCraft }, { name: '玻璃工艺品', icon: iconOfficeGlassCraft }, { name: '陶瓷工艺品', icon: iconOfficeCeramicCraft }, { name: '木质工艺品', icon: iconOfficeWoodCraft }, { name: '其他工艺品', icon: iconOfficeMisc }
  ],
  '气氛、布置用品': [
    { name: '气球', icon: iconOfficeBalloon }, { name: '拉花/彩带', icon: iconOfficeRibbon }, { name: '节日彩灯', icon: iconOfficeFestivalLight }, { name: '布置套装', icon: iconOfficeDecorSet }, { name: '背景布/幕', icon: iconOfficeBackdrop }, { name: '其他气氛布置', icon: iconOfficeMisc }
  ],
  书写工具: [
    { name: '中性笔', icon: iconOfficeGelPen }, { name: '圆珠笔', icon: iconOfficeBallpoint }, { name: '钢笔', icon: iconOfficeFountainPen }, { name: '铅笔/自动铅笔', icon: iconOfficePencil }, { name: '记号笔/白板笔', icon: iconOfficeMarker }, { name: '其他书写工具', icon: iconOfficeMisc }
  ],
  学习文具: [
    { name: '橡皮', icon: iconOfficeEraser }, { name: '尺子/圆规', icon: iconOfficeRuler }, { name: '笔袋/笔盒', icon: iconOfficePencilCase }, { name: '削笔器', icon: iconOfficeSharpener }, { name: '文具套装', icon: iconOfficeStationerySet }, { name: '其他学习文具', icon: iconOfficeMisc }
  ],
  仿真园艺: [
    { name: '仿真花', icon: iconOfficeArtificialFlower }, { name: '仿真绿植', icon: iconOfficeArtificialPlant }, { name: '仿真草坪', icon: iconOfficeArtificialLawn }, { name: '仿真树', icon: iconOfficeArtificialTree }, { name: '仿真果蔬', icon: iconOfficeArtificialFruit }, { name: '其他仿真园艺', icon: iconOfficeMisc }
  ],
  钥匙配饰: [
    { name: '钥匙扣', icon: iconHwKeychain }, { name: '钥匙包', icon: iconOfficeKeyBag }, { name: '钥匙圈/环', icon: iconOfficeKeyRing }, { name: '卡套/证件扣', icon: iconOfficeCardHolder }, { name: '钥匙链', icon: iconOfficeKeyChain }, { name: '其他钥匙配饰', icon: iconOfficeMisc }
  ],
  纸品本册: [
    { name: '笔记本', icon: iconOfficeNotebook }, { name: '记事本', icon: iconOfficeMemoPad }, { name: '线圈本', icon: iconOfficeSpiralBook }, { name: '活页本', icon: iconOfficeLooseLeaf }, { name: '便签本', icon: iconOfficeStickyNote }, { name: '其他纸品本册', icon: iconOfficeMisc }
  ],
  圣诞用品: [
    { name: '圣诞树', icon: iconOfficeChristmasTree }, { name: '圣诞球/挂饰', icon: iconOfficeChristmasBall }, { name: '圣诞帽', icon: iconOfficeChristmasHat }, { name: '圣诞灯串', icon: iconOfficeChristmasLight }, { name: '圣诞袜/礼品袋', icon: iconOfficeChristmasSock }, { name: '其他圣诞用品', icon: iconOfficeMisc }
  ],
  '美术、书法、绘图用品': [
    { name: '颜料', icon: iconOfficePaint }, { name: '画笔/毛笔', icon: iconOfficePaintBrush }, { name: '画板/画架', icon: iconOfficeEasel }, { name: '宣纸/书画纸', icon: iconOfficeXuanPaper }, { name: '调色盘', icon: iconOfficePalette }, { name: '其他美术用品', icon: iconOfficeMisc }
  ],
  办公收纳: [
    { name: '文件架/文件框', icon: iconOfficeFileRack }, { name: '桌面收纳盒', icon: iconHomeDeskOrganizer }, { name: '笔筒', icon: iconOfficePenHolder }, { name: '资料册', icon: iconOfficeDocumentFile }, { name: '收纳篮', icon: iconHomeStorageBasket }, { name: '其他办公收纳', icon: iconOfficeMisc }
  ],
  展示用品: [
    { name: '展示架', icon: iconOfficeDisplayRack }, { name: '广告牌/展示牌', icon: iconOfficeDisplayBoard }, { name: '灯箱', icon: iconOfficeLightBox }, { name: '易拉宝', icon: iconOfficeRollBanner }, { name: '橱窗道具', icon: iconOfficeWindowProp }, { name: '其他展示用品', icon: iconOfficeMisc }
  ],
  '装订、胶粘、桌面用品': [
    { name: '订书机/订书针', icon: iconOfficeStapler }, { name: '打孔器', icon: iconOfficeHolePunch }, { name: '胶水/胶棒', icon: iconOfficeGlue }, { name: '热熔胶枪', icon: iconHwGlueGun }, { name: '桌面垫/桌布', icon: iconOfficeDeskMat }, { name: '其他装订胶粘', icon: iconOfficeMisc }
  ],
  节庆用品: [
    { name: '节日灯笼', icon: iconOfficeLantern }, { name: '彩旗/吊饰', icon: iconOfficeBunting }, { name: '节庆礼盒', icon: iconOfficeFestivalGiftBox }, { name: '派对用品', icon: iconOfficePartySupply }, { name: '庆典道具', icon: iconOfficeCeremonyProp }, { name: '其他节庆用品', icon: iconOfficeMisc }
  ],
  办公设备: [
    { name: '打印机', icon: iconOfficePrinter }, { name: '碎纸机', icon: iconOfficeShredder }, { name: '考勤机', icon: iconOfficeAttendance }, { name: '塑封机', icon: iconOfficeLaminator }, { name: '点钞机', icon: iconOfficeMoneyCounter }, { name: '其他办公设备', icon: iconOfficeMisc }
  ],
  商务礼品: [
    { name: '礼品套装', icon: iconOfficeGiftSet }, { name: '定制奖杯', icon: iconOfficeTrophy }, { name: '商务笔记本', icon: iconOfficeBusinessNotebook }, { name: '礼品U盘', icon: iconOfficeGiftUsb }, { name: '礼品笔', icon: iconOfficeGiftPen }, { name: '其他商务礼品', icon: iconOfficeMisc }
  ],
  婚庆用品: [
    { name: '喜帖/请柬', icon: iconOfficeInvitation }, { name: '婚庆布置', icon: iconOfficeWeddingDecor }, { name: '喜糖盒', icon: iconOfficeCandyBox }, { name: '婚纱配饰', icon: iconOfficeWeddingAccessory }, { name: '红包', icon: iconOfficeRedEnvelope }, { name: '其他婚庆用品', icon: iconOfficeMisc }
  ],
  手账: [
    { name: '手账本', icon: iconOfficePlannerBook }, { name: '和纸胶带', icon: iconOfficeWashiTape }, { name: '贴纸', icon: iconOfficeSticker }, { name: '手账笔', icon: iconOfficePlannerPen }, { name: '手账套装', icon: iconOfficePlannerSet }, { name: '其他手账用品', icon: iconOfficeMisc }
  ],
  乐器: [
    { name: '吉他', icon: iconOfficeGuitar }, { name: '口琴', icon: iconOfficeHarmonica }, { name: '尤克里里', icon: iconOfficeUkulele }, { name: '鼓/打击乐器', icon: iconOfficeDrum }, { name: '笛/箫', icon: iconOfficeFluteCn }, { name: '其他乐器', icon: iconOfficeMisc }
  ],
  行政用品: [
    { name: '印章', icon: iconOfficeSeal }, { name: '印台/印油', icon: iconOfficeInkPad }, { name: '旗帜/旗杆', icon: iconOfficeFlag }, { name: '证件卡套', icon: iconOfficeIdHolder }, { name: '公章盒', icon: iconOfficeSealBox }, { name: '其他行政用品', icon: iconOfficeMisc }
  ],
  创意礼品: [
    { name: '创意摆件', icon: iconOfficeCreativeOrnament }, { name: '创意杯', icon: iconOfficeCreativeCup }, { name: '创意灯', icon: iconOfficeCreativeLight }, { name: '创意玩具', icon: iconOfficeCreativeToy }, { name: '定制礼品', icon: iconOfficeCustomGift }, { name: '其他创意礼品', icon: iconOfficeMisc }
  ],
  工艺摆件: [
    { name: '树脂摆件', icon: iconOfficeResinOrnament }, { name: '金属摆件', icon: iconOfficeMetalOrnament }, { name: '木雕摆件', icon: iconOfficeWoodOrnament }, { name: '陶瓷摆件', icon: iconOfficeCeramicOrnament }, { name: '水晶摆件', icon: iconOfficeCrystalOrnament }, { name: '其他工艺摆件', icon: iconOfficeMisc }
  ],
  办公用纸: [
    { name: '复印纸', icon: iconOfficeCopyPaper }, { name: '打印纸', icon: iconOfficePrintPaper }, { name: '传真纸', icon: iconOfficeFaxPaper }, { name: '收银纸', icon: iconOfficeCashPaper }, { name: '相纸', icon: iconOfficePhotoPaper }, { name: '其他办公用纸', icon: iconOfficeMisc }
  ],
  文化用品: [
    { name: '书签', icon: iconHwBookmark }, { name: '文创产品', icon: iconOfficeCulturalCreative }, { name: '字画', icon: iconOfficePainting }, { name: '香道用品', icon: iconOfficeIncenseWay }, { name: '茶道配件', icon: iconOfficeTeaAccessory }, { name: '其他文化用品', icon: iconOfficeMisc }
  ],
  '动漫/影视/明星周边': [
    { name: '手办', icon: iconOfficeFigure }, { name: '徽章/吧唧', icon: iconOfficeAnimeBadge }, { name: '海报/明信片', icon: iconOfficePoster }, { name: 'cos道具', icon: iconOfficeCosProp }, { name: '挂件', icon: iconOfficeCharm }, { name: '其他周边', icon: iconOfficeMisc }
  ],
  财务用品: [
    { name: '计算器', icon: iconOfficeCalculator }, { name: '账本/账册', icon: iconOfficeAccountBook }, { name: '票据夹', icon: iconOfficeReceiptClip }, { name: '算盘', icon: iconOfficeAbacus }, { name: '财务印章', icon: iconOfficeFinanceSeal }, { name: '其他财务用品', icon: iconOfficeMisc }
  ],
  宗教用品: [
    { name: '佛珠/念珠', icon: iconOfficePrayerBeads }, { name: '香/香炉', icon: iconOfficeIncenseBurner }, { name: '宗教挂件', icon: iconOfficeReligiousPendant }, { name: '供具', icon: iconOfficeOfferingVessel }, { name: '宗教服饰', icon: iconOfficeReligiousGarment }, { name: '其他宗教用品', icon: iconOfficeMisc }
  ],
  耗材: [
    { name: '墨盒/墨仓', icon: iconOfficeInkCartridge }, { name: '硒鼓', icon: iconOfficeTonerCartridge }, { name: '碳粉', icon: iconOfficeTonerPowder }, { name: '色带', icon: iconOfficePrinterRibbon }, { name: '3D打印耗材', icon: iconHw3dConsumable }, { name: '其他耗材', icon: iconOfficeMisc }
  ],
  '书籍、出版物': [
    { name: '图书', icon: iconOfficeBook }, { name: '期刊/杂志', icon: iconOfficeMagazine }, { name: '教辅材料', icon: iconOfficeTeachingAid }, { name: '地图', icon: iconOfficeMap }, { name: '音像制品', icon: iconOfficeAvProduct }, { name: '其他出版物', icon: iconOfficeMisc }
  ],
  '聚会/魔术/演出用品': [
    { name: '魔术道具', icon: iconOfficeMagicProp }, { name: '演出服', icon: iconOfficePerformanceCostume }, { name: '派对面具', icon: iconOfficePartyMask }, { name: '荧光棒', icon: iconOfficeGlowStick }, { name: '舞台道具', icon: iconOfficeStageProp }, { name: '其他演出用品', icon: iconOfficeMisc }
  ],
  '祭祀/殡葬用品': [
    { name: '香烛', icon: iconOfficeCandle }, { name: '纸制品祭祀', icon: iconOfficePaperRitual }, { name: '殡葬服饰', icon: iconOfficeFuneralGarment }, { name: '骨灰盒', icon: iconOfficeUrn }, { name: '祭祀套装', icon: iconOfficeRitualSet }, { name: '其他祭祀用品', icon: iconOfficeMisc }
  ],
  '教学模型、器材': [
    { name: '教学模型', icon: iconHwTeachingModel }, { name: '显微镜', icon: iconOfficeMicroscope }, { name: '地球仪', icon: iconOfficeGlobe }, { name: '教学挂图', icon: iconOfficeTeachingChart }, { name: '实验器材', icon: iconOfficeLabEquipment }, { name: '其他教学器材', icon: iconOfficeMisc }
  ],
  民间工艺品: [
    { name: '剪纸', icon: iconOfficePaperCutting }, { name: '刺绣', icon: iconOfficeEmbroidery }, { name: '泥塑', icon: iconOfficeClayFigure }, { name: '面塑', icon: iconOfficeDoughFigure }, { name: '编织工艺', icon: iconOfficeWeaving }, { name: '其他民间工艺', icon: iconOfficeMisc }
  ],
  工艺品配件: [
    { name: '珠子/散珠', icon: iconOfficeBeads }, { name: '流苏/穗', icon: iconOfficeTassel }, { name: '中国结配件', icon: iconOfficeChinaKnot }, { name: '工艺绳线', icon: iconOfficeCraftCord }, { name: '底座/托架', icon: iconOfficeBaseStand }, { name: '其他工艺品配件', icon: iconOfficeMisc }
  ],
  '邮票/钱币/纪念币': [
    { name: '邮票', icon: iconOfficeStamp }, { name: '纪念币', icon: iconHwCoin }, { name: '钱币册', icon: iconOfficeCoinAlbum }, { name: '收藏卡', icon: iconOfficeCollectionCard }, { name: '鉴定盒', icon: iconOfficeGradingCase }, { name: '其他钱币收藏', icon: iconOfficeMisc }
  ],
  实验室用品: [
    { name: '烧杯', icon: iconOfficeBeaker }, { name: '试管', icon: iconOfficeTestTube }, { name: '量筒', icon: iconOfficeCylinder }, { name: '滴管', icon: iconOfficeDropper }, { name: '实验架', icon: iconOfficeLabRack }, { name: '其他实验室用品', icon: iconOfficeMisc }
  ],
  '古董/古玩/收藏': [
    { name: '瓷器收藏', icon: iconOfficePorcelainCollect }, { name: '玉器收藏', icon: iconOfficeJadeCollect }, { name: '铜器收藏', icon: iconOfficeBronzeCollect }, { name: '字画收藏', icon: iconOfficePaintingCollect }, { name: '收藏盒', icon: iconOfficeCollectBox }, { name: '其他古董收藏', icon: iconOfficeMisc }
  ],
  学习类电子产品: [
    { name: '学习机', icon: iconOfficeStudyMachine }, { name: '点读笔', icon: iconOfficeReadingPen }, { name: '电子词典', icon: iconOfficeEDictionary }, { name: '复读机', icon: iconOfficeRepeater }, { name: '早教机', icon: iconOfficeEarlyEducation }, { name: '其他学习电子', icon: iconOfficeMisc }
  ],
  春节用品: [
    { name: '春联', icon: iconOfficeCouplet }, { name: '窗花', icon: iconOfficeWindowFlower }, { name: '红包/利是封', icon: iconOfficeLaiSee }, { name: '灯笼', icon: iconOfficeLanternCny }, { name: '年画', icon: iconOfficeNewYearPainting }, { name: '其他春节用品', icon: iconOfficeMisc }
  ],
  乐器配件: [
    { name: '琴弦', icon: iconOfficeStrings }, { name: '拨片', icon: iconOfficePick }, { name: '乐器包', icon: iconOfficeInstrumentBag }, { name: '调音器', icon: iconOfficeTuner }, { name: '支架/背带', icon: iconOfficeStandStrap }, { name: '其他乐器配件', icon: iconOfficeMisc }
  ],
  西洋乐器: [
    { name: '小提琴', icon: iconOfficeViolin }, { name: '钢琴', icon: iconOfficePiano }, { name: '萨克斯', icon: iconOfficeSaxophone }, { name: '长笛', icon: iconOfficeFlute }, { name: '电子琴', icon: iconOfficeKeyboard }, { name: '其他西洋乐器', icon: iconOfficeMisc }
  ],
  民族乐器: [
    { name: '古筝', icon: iconOfficeGuzheng }, { name: '琵琶', icon: iconOfficePipa }, { name: '二胡', icon: iconOfficeErhu }, { name: '葫芦丝', icon: iconOfficeHulusi }, { name: '扬琴', icon: iconOfficeYangqin }, { name: '其他民族乐器', icon: iconOfficeMisc }
  ],
  'MIDI乐器/电脑音乐': [
    { name: 'MIDI键盘', icon: iconOfficeMidiKeyboard }, { name: '声卡', icon: iconOfficeSoundCard }, { name: '控制器', icon: iconOfficeMidiController }, { name: '电脑音乐软件', icon: iconOfficeMusicSoftware }, { name: '监听耳机', icon: iconOfficeMonitorHeadphone }, { name: '其他电脑音乐', icon: iconOfficeMisc }
  ],
  '帽子/头巾': [
    { name: '成人帽', icon: iconC1688_1829 }, { name: '帽子/头巾 配件', icon: iconC1688_127446008 }, { name: '表演/节庆帽', icon: iconC1688_127504003 }, { name: '工作帽/职业帽', icon: iconC1688_127452005 }, { name: '地区特色头巾', icon: iconC1688_127492007 }, { name: '披肩帽/连体帽', icon: iconC1688_127462005 },
    { name: '魔术头巾', icon: iconC1688_201350711 }, { name: '渔夫帽', icon: '📦' }, { name: '空顶帽', icon: '📦' }, { name: '防晒帽', icon: '📦' }
  ],
  '手饰': [
    { name: '手链', icon: iconC1688_1037268 }, { name: '戒指', icon: iconC1688_122706005 }, { name: '手镯', icon: iconC1688_122722002 }, { name: '手串', icon: iconC1688_125742005 }, { name: '手环', icon: iconC1688_122722003 }, { name: '手绳', icon: iconC1688_201828915 },
    { name: '一次性手环', icon: iconC1688_201231009 }, { name: '指环', icon: iconC1688_122668002 }
  ],
  '饰品配件': [
    { name: '饰品配件', icon: iconC1688_1753 }
  ],
  '发饰、头饰': [
    { name: '发夹', icon: iconC1688_122722001 }, { name: '发箍', icon: iconC1688_122700004 }, { name: '发圈', icon: iconC1688_122710002 }, { name: '发带', icon: iconC1688_1037264 }, { name: '皇冠', icon: iconC1688_122700005 }, { name: '发簪', icon: iconC1688_122708004 },
    { name: '发绳', icon: iconC1688_122698006 }, { name: '盘发器', icon: iconC1688_123280004 }, { name: '发卡', icon: iconC1688_122702004 }, { name: '插梳', icon: iconC1688_122706004 }, { name: '头纱', icon: iconC1688_122708003 }, { name: '发梳头饰', icon: iconC1688_122702005 },
    { name: '头花', icon: iconC1688_201559209 }, { name: '发网', icon: iconC1688_201556017 }, { name: '发钗', icon: iconC1688_122704003 }, { name: '其他发饰', icon: iconC1688_201201401 }, { name: '刘海贴', icon: iconC1688_123270005 }, { name: '发链', icon: iconC1688_201895205 },
    { name: '发冠', icon: iconC1688_122698005 }, { name: '垫发器', icon: iconC1688_123282005 }, { name: 'BB夹', icon: '📦' }
  ],
  '项饰': [
    { name: '项链', icon: iconC1688_1037275 }, { name: '吊坠', icon: iconC1688_122708005 }, { name: '项坠', icon: iconC1688_122384002 }, { name: '项圈', icon: iconC1688_122402002 }, { name: '锁骨链', icon: iconC1688_201878006 }
  ],
  '围巾/丝巾/防晒衣': [
    { name: '围巾', icon: iconC1688_325 }, { name: '披肩', icon: iconC1688_127498006 }, { name: '丝巾', icon: iconC1688_127490005 }, { name: '围脖', icon: iconC1688_127484007 }, { name: '围巾/丝巾/披肩 配件', icon: iconC1688_1045424 }, { name: '防晒面纱、防晒面罩', icon: iconC1688_201345718 },
    { name: '斗篷', icon: iconC1688_201152312 }, { name: '其它巾类', icon: iconC1688_127486009 }, { name: '防晒衣', icon: iconC1688_201179101 }, { name: '绶带', icon: iconC1688_201160601 }, { name: '防晒脖套', icon: iconC1688_202029501 }
  ],
  '眼镜及配件': [
    { name: '太阳镜', icon: iconC1688_1031922 }, { name: '框架眼镜', icon: iconC1688_1033155 }, { name: '老花镜', icon: iconC1688_127896010 }, { name: '眼镜盒、眼镜袋、眼镜包', icon: iconC1688_1033151 }, { name: '眼镜片', icon: iconC1688_1033153 }, { name: '眼镜布', icon: iconC1688_1033150 },
    { name: '光学眼镜', icon: iconC1688_201034004 }, { name: '护目镜', icon: iconC1688_124742036 }, { name: '防滑耳套、鼻托', icon: iconC1688_201276073 }, { name: '儿童太阳镜', icon: iconC1688_124154001 }, { name: '派对眼镜', icon: iconC1688_201028005 }, { name: '眼镜链', icon: iconC1688_201194102 },
    { name: '其他眼镜', icon: iconC1688_1033148 }, { name: '儿童框架镜', icon: iconC1688_127894010 }, { name: '眼镜清洗剂', icon: iconC1688_201163103 }, { name: '配镜设备及配件', icon: iconC1688_201028006 }, { name: '防辐射眼镜', icon: iconC1688_124746031 }, { name: '镜架配件', icon: iconC1688_1033149 },
    { name: '视力表', icon: iconC1688_201248806 }, { name: '眼镜及配件定制', icon: iconC1688_127924009 }, { name: '3D眼镜', icon: iconC1688_124152001 }, { name: '防蓝光眼镜', icon: '📦' }, { name: '其他防护眼镜', icon: iconC1688_124746032 }
  ],
  '耳饰': [
    { name: '耳钉', icon: iconC1688_1037271 }, { name: '耳环', icon: iconC1688_122700006 }, { name: '耳扣', icon: iconC1688_122706006 }, { name: '耳夹', icon: iconC1688_122708006 }, { name: '耳坠', icon: iconC1688_122700007 }, { name: '耳钩', icon: iconC1688_122702006 },
    { name: '耳线', icon: iconC1688_122700008 }, { name: '耳圈', icon: iconC1688_202032101 }, { name: '耳挂', icon: iconC1688_201973702 }
  ],
  '手套/袖套': [
    { name: '成人手套', icon: iconC1688_1034419 }, { name: '袖套', icon: iconC1688_201183901 }, { name: '防晒袖套', icon: iconC1688_201331602 }, { name: '婚庆手套', icon: iconC1688_201158704 }, { name: '防晒手套', icon: iconC1688_202029201 }, { name: '手套配件', icon: iconC1688_127484009 },
    { name: '防抓手套', icon: iconC1688_201157203 }
  ],
  '半成品饰品配件': [
    { name: 'diy饰品', icon: iconC1688_201240201 }, { name: '散珠/串珠', icon: iconC1688_201239901 }, { name: '链子/链条', icon: iconC1688_201238802 }, { name: '其他饰品配件', icon: iconC1688_201238102 }, { name: '绳/线', icon: iconC1688_201240101 }, { name: '挂件/坠子', icon: iconC1688_201237804 },
    { name: '饰品扣', icon: iconC1688_201239402 }, { name: '发饰、头饰配件', icon: iconC1688_201238002 }, { name: '耳饰配件', icon: iconC1688_201238603 }, { name: '水钻', icon: iconC1688_201240001 }, { name: '工具', icon: iconC1688_201233604 }, { name: '装饰配件', icon: iconC1688_201239002 },
    { name: '连接件', icon: iconC1688_201237303 }, { name: '饰品针', icon: iconC1688_201235503 }
  ],
  '表': [
    { name: '石英表', icon: iconC1688_124264005 }, { name: '机械表', icon: iconC1688_124262004 }, { name: '电子表', icon: iconC1688_124272002 }, { name: '表带', icon: iconC1688_124272005 }, { name: '表盒', icon: iconC1688_124190016 }, { name: '其他表配件', icon: iconC1688_124262007 },
    { name: '调表器', icon: iconC1688_124190015 }, { name: '怀表', icon: iconC1688_201256126 }, { name: '机芯', icon: iconC1688_124270004 }, { name: '儿童表', icon: iconC1688_127864011 }, { name: '表壳', icon: iconC1688_124268004 }, { name: '表针', icon: iconC1688_124272004 },
    { name: '表面', icon: iconC1688_124262005 }, { name: '其他表', icon: iconC1688_124190014 }, { name: '表盘', icon: iconC1688_124274001 }, { name: '表及配件加工定制', icon: iconC1688_127924013 }, { name: '表把', icon: iconC1688_124270005 }, { name: '光波表', icon: iconC1688_124272003 },
    { name: '表后盖', icon: iconC1688_124262006 }, { name: '电波表', icon: iconC1688_124270003 }
  ],
  '腰带/腰链/腰封': [
    { name: '腰带', icon: iconC1688_1043131 }, { name: '腰链', icon: iconC1688_127464011 }, { name: '皮带扣', icon: iconC1688_201336315 }, { name: '腰封', icon: iconC1688_127500008 }, { name: '腰部配件', icon: iconC1688_1034446 }, { name: '腰饰', icon: iconC1688_127486011 },
    { name: '腰托', icon: iconC1688_127498007 }
  ],
  '饰品挂饰': [
    { name: '挂饰挂件', icon: iconC1688_201305130 }, { name: '手机链', icon: '📦' }
  ],
  '儿童帽子/围巾/手套/配件': [
    { name: '儿童帽', icon: iconC1688_127496007 }, { name: '儿童手套', icon: iconC1688_127486010 }, { name: '儿童围巾', icon: iconC1688_127442011 }, { name: '儿童袖套', icon: iconC1688_201754607 }
  ],
  '衣饰': [
    { name: '胸针', icon: iconC1688_122306007 }, { name: '毛衣链', icon: iconC1688_1748 }, { name: '其他衣饰', icon: iconC1688_122372007 }, { name: '胸花', icon: iconC1688_122338007 }, { name: '丝巾扣', icon: iconC1688_201774003 }, { name: '长款项链', icon: iconC1688_122306008 },
    { name: '领针', icon: iconC1688_122318005 }
  ],
  '服饰配件': [
    { name: 'DIY服饰配件', icon: iconC1688_201253103 }, { name: '护膝', icon: iconC1688_201159602 }, { name: 'cosplay服饰配件', icon: iconC1688_201255802 }, { name: '吊裤带、背带', icon: iconC1688_1044775 }, { name: '裙撑', icon: iconC1688_127294023 }, { name: '袖扣', icon: iconC1688_122388003 },
    { name: '舞蹈/健美操/体操配饰', icon: iconC1688_201159402 }, { name: '节庆服饰配件', icon: iconC1688_201251806 }, { name: '矫正带', icon: iconC1688_201222403 }, { name: '情趣配饰', icon: iconC1688_201160501 }, { name: '婚庆服饰配件', icon: iconC1688_201249108 }, { name: '口袋巾', icon: iconC1688_125752003 },
    { name: '夜店服饰配件', icon: iconC1688_201257501 }, { name: '运动颈环/手环/指环', icon: iconC1688_201160401 }, { name: '防晒腿套', icon: iconC1688_202029301 }, { name: '袖章', icon: iconC1688_122310005 }, { name: '军迷配饰', icon: iconC1688_201156602 }
  ],
  '生活口罩、耳罩': [
    { name: '生活口罩', icon: iconC1688_122396004 }, { name: '耳罩', icon: iconC1688_1043395 }
  ],
  '首饰套装': [
    { name: '首饰套装', icon: iconC1688_1746 }
  ],
  '儿童饰品': [
    { name: '儿童发饰', icon: iconC1688_201230202 }, { name: '儿童手饰', icon: iconC1688_201151506 }, { name: '儿童项饰', icon: iconC1688_201148002 }, { name: '其他儿童饰品及配件', icon: iconC1688_201229606 }, { name: '儿童耳饰', icon: iconC1688_201151804 }, { name: '儿童脚饰', icon: iconC1688_201545016 }
  ],
  '珠宝饰品': [
    { name: '天然珍珠其他饰品', icon: iconC1688_127406012 }, { name: '莫桑钻、仿真钻手饰', icon: iconC1688_127822005 }, { name: '天然珍珠项饰', icon: iconC1688_127422012 }, { name: '珠宝首饰定制', icon: iconC1688_127868011 }, { name: '天然珍珠耳饰', icon: iconC1688_127314004 }, { name: '翡翠手饰', icon: iconC1688_127432001 },
    { name: '和田玉其他饰品', icon: iconC1688_127490001 }, { name: '翡翠项饰', icon: iconC1688_127414004 }, { name: '黄金手饰', icon: iconC1688_127406008 }, { name: '莫桑钻、仿真钻耳饰', icon: iconC1688_127812008 }, { name: '天然珍珠手饰', icon: iconC1688_127418012 }, { name: '莫桑钻、仿真钻项饰', icon: iconC1688_127834008 },
    { name: '和田玉手饰', icon: iconC1688_127448002 }, { name: '莫桑钻、仿真钻其他饰品', icon: iconC1688_127826004 }, { name: 'K金项饰', icon: iconC1688_127426005 }, { name: '黄金项饰', icon: iconC1688_127406007 }, { name: '彩色宝石/贵重宝石手饰', icon: iconC1688_127412004 }, { name: '彩色宝石/贵重宝石其他饰品', icon: iconC1688_127394009 },
    { name: '天然玉石手饰', icon: iconC1688_127394007 }, { name: '天然珍珠首饰套装', icon: iconC1688_127424008 }, { name: '和田玉挂饰', icon: iconC1688_201547312 }, { name: '和田玉项饰', icon: iconC1688_127278006 }, { name: '其他贵金属饰品', icon: iconC1688_201620702 }, { name: '琥珀手饰', icon: iconC1688_127450002 },
    { name: 'K金其他饰品', icon: iconC1688_127398005 }, { name: 'K金手饰', icon: iconC1688_127404008 }, { name: '天然珍珠胸饰', icon: iconC1688_127398007 }, { name: '天然玉石项饰', icon: iconC1688_127406005 }, { name: '翡翠其他饰品', icon: iconC1688_127422003 }, { name: '琥珀其他饰品', icon: iconC1688_127494001 },
    { name: '翡翠耳饰', icon: iconC1688_127394008 }, { name: 'K金耳饰', icon: iconC1688_127300006 }, { name: '黄金其他饰品、投资黄金', icon: iconC1688_127402007 }, { name: '天然玉石其他饰品', icon: iconC1688_127426003 }, { name: '天然玉石耳饰', icon: iconC1688_127322002 }, { name: '琥珀项饰', icon: iconC1688_127466002 },
    { name: '黄金耳饰', icon: iconC1688_127388007 }, { name: '钻石手饰', icon: iconC1688_127464001 }, { name: '彩色宝石/贵重宝石项饰', icon: iconC1688_127402004 }, { name: '铂金/PT其他饰品、投资铂金', icon: iconC1688_127434003 }, { name: '彩色宝石/贵重宝石耳饰', icon: iconC1688_127424003 }, { name: '琥珀耳饰', icon: iconC1688_127312004 },
    { name: '翡翠首饰套装', icon: iconC1688_127420009 }, { name: '铂金/PT项饰', icon: iconC1688_127402008 }, { name: '天然玉石首饰套装', icon: iconC1688_127414003 }, { name: 'k金首饰套装', icon: iconC1688_127400009 }, { name: '钻石项饰', icon: iconC1688_127462001 }, { name: '钻石其他饰品', icon: iconC1688_127464002 },
    { name: '彩色宝石/贵重宝石首饰套装', icon: iconC1688_127434001 }, { name: '铂金/PT耳饰', icon: iconC1688_127406009 }, { name: '钻石耳饰', icon: iconC1688_127294004 }, { name: '天然玉石发饰', icon: iconC1688_127400004 }, { name: '琥珀首饰套装', icon: iconC1688_127492001 }, { name: '莫桑钻、仿真钻发饰', icon: iconC1688_127814005 },
    { name: '黄金脚饰', icon: iconC1688_127412006 }, { name: '钻石首饰套装', icon: iconC1688_127466001 }, { name: '铂金/PT首饰套装', icon: iconC1688_127390016 }
  ],
  '领部配件': [
    { name: '假领', icon: iconC1688_201158002 }, { name: '领带', icon: iconC1688_326 }, { name: '领结/领花', icon: iconC1688_122402001 }, { name: '领带夹', icon: iconC1688_127500009 }, { name: '领结（即将作废，请勿发布）', icon: iconC1688_127496011 }
  ],
  '穿刺饰品': [
    { name: '其他穿刺饰品', icon: iconC1688_201221407 }, { name: '鼻饰', icon: iconC1688_201217611 }, { name: '唇饰', icon: iconC1688_201222610 }, { name: '耳廓、耳扩', icon: iconC1688_201221006 }, { name: '舌饰', icon: iconC1688_201228805 }, { name: '耳骨钉', icon: '📦' }
  ],
  '饰品展示架': [
    { name: '饰品展示架', icon: iconC1688_1044138 }
  ],
  '围巾/帽子/手套 多件套': [
    { name: '3件套', icon: iconC1688_127462006 }, { name: '2件套', icon: iconC1688_127446009 }, { name: '其它多件套', icon: iconC1688_1034406 }, { name: '帽子+手套2件套（作废）', icon: iconC1688_127496010 }, { name: '口罩+耳罩2件套（作废）', icon: iconC1688_127500007 }, { name: '围巾+手套2件套（作废）', icon: iconC1688_127496009 }
  ],
  '服装展示道具': [
    { name: '服装陈列架、中岛架', icon: iconC1688_1037031 }, { name: '模特', icon: iconC1688_1037034 }, { name: '展示衣架', icon: iconC1688_1037033 }, { name: '其它服装展示道具', icon: iconC1688_1037027 }, { name: '尺码圈', icon: iconC1688_1037028 }, { name: '服装展示柜', icon: iconC1688_1037030 },
    { name: '展示裤架', icon: iconC1688_1037032 }
  ],
  '脚饰脐饰及其他饰品': [
    { name: '脚饰', icon: iconC1688_1745 }, { name: '脐饰', icon: iconC1688_122702003 }, { name: '其他首饰', icon: iconC1688_1743 }, { name: '身体链', icon: iconC1688_201867501 }, { name: '库存饰品', icon: iconC1688_1039848 }
  ],
  '佛珠/念珠': [
    { name: '佛珠/念珠', icon: iconC1688_201335221 }
  ],
  '饰品定制': [
    { name: '饰品定制', icon: iconC1688_127174002 }
  ],
  '饰品保养鉴定': [
    { name: '饰品保养鉴定', icon: iconC1688_1033987 }
  ],
  '天然半宝晶石饰品': [
    { name: '天然水晶手饰', icon: iconC1688_201858803 }, { name: '天然水晶半成品饰品', icon: iconC1688_201873301 }, { name: '天然水晶奇石', icon: iconC1688_201870302 }, { name: '玛瑙半成品饰品', icon: iconC1688_201868302 }, { name: '天然水晶项饰', icon: iconC1688_201869602 }, { name: '玛瑙手饰', icon: iconC1688_201873401 },
    { name: '天然水晶戒指', icon: iconC1688_201866703 }, { name: '天然水晶耳饰', icon: iconC1688_201871202 }, { name: '玛瑙项饰', icon: iconC1688_201868602 }, { name: '玛瑙戒指', icon: iconC1688_201859004 }, { name: '玛瑙耳饰', icon: iconC1688_201871702 }
  ],
  '胸饰': [
    { name: '胸饰', icon: iconC1688_201220505 }
  ],
  '腰部饰品': [
    { name: '腰部饰品', icon: iconC1688_201221212 }
  ],
  '合成/人工珠宝玉石饰品': [
    { name: '合成/培育钻石裸石', icon: iconC1688_201901402 }, { name: '合成/培育钻石戒指', icon: iconC1688_201897602 }, { name: '合成/培育钻石耳饰', icon: iconC1688_201900201 }, { name: '合成/培育钻石项饰', icon: iconC1688_201901401 }, { name: '合成/培育钻石手饰', icon: iconC1688_201900301 }
  ],
  '服饰配件定制': [
    { name: '服饰配件定制', icon: iconC1688_127162001 }
  ],
  '背饰': [
    { name: '背饰', icon: iconC1688_201228407 }
  ],
  '古风饰品': [
    { name: '凤冠', icon: iconC1688_201834316 }, { name: '古风扇子', icon: '📦' }
  ],
  '服饰项目合作': [
    { name: '服饰项目合作', icon: iconC1688_1034448 }
  ],
  '山地、野营用品': [
    { name: '其他户外用品', icon: iconC1688_1033504 }, { name: '野营折叠桌椅', icon: iconC1688_122098004 }, { name: '野营灯、露营灯', icon: iconC1688_1033511 }, { name: '野餐炉具', icon: iconC1688_123110002 }, { name: '帐篷', icon: iconC1688_201901404 }, { name: '野营睡袋', icon: iconC1688_1033513 },
    { name: '登山杖、滑雪杖', icon: iconC1688_1033508 }, { name: '防潮垫、地席、野餐垫', icon: iconC1688_1033506 }, { name: '登山扣、钩', icon: iconC1688_1816 }, { name: '户外炊具', icon: iconC1688_123122001 }, { name: '吊床', icon: iconC1688_1033512 }, { name: '户外头灯', icon: iconC1688_123168001 },
    { name: '户外望远镜', icon: iconC1688_123162001 }, { name: '露营零配件', icon: iconC1688_201909501 }, { name: '营地推车', icon: iconC1688_201910202 }, { name: '户外充气床', icon: iconC1688_123118002 }, { name: '户外折叠床', icon: iconC1688_123122002 }, { name: '天幕', icon: iconC1688_201909601 },
    { name: '户外夜视仪', icon: iconC1688_124812001 }, { name: '指南针、户外标识', icon: iconC1688_1033510 }, { name: '伪装网', icon: iconC1688_124856002 }, { name: '户外充气垫', icon: iconC1688_201907602 }, { name: '野营信号灯、救生灯', icon: iconC1688_123168002 }, { name: '登山包', icon: iconC1688_202152333 },
    { name: '帐篷、天幕、帐篷配件', icon: iconC1688_1033514 }, { name: '登山表', icon: iconC1688_122122002 }
  ],
  '瑜伽/健身服': [
    { name: '瑜伽服', icon: iconC1688_1037036 }, { name: '瑜伽长裤', icon: iconC1688_201877706 }, { name: '运动紧身裤', icon: iconC1688_125314001 }, { name: '运动内衣', icon: iconC1688_125312002 }, { name: '健身服', icon: iconC1688_1031887 }, { name: '瑜伽套装', icon: iconC1688_201883105 },
    { name: '瑜伽外套', icon: iconC1688_201883705 }, { name: '瑜伽背心', icon: iconC1688_201888305 }, { name: '瑜伽T恤', icon: iconC1688_201908501 }, { name: '瑜伽中/短裤', icon: iconC1688_201886304 }, { name: '健身套装', icon: iconC1688_123116001 }, { name: '瑜伽连体衣', icon: iconC1688_201901603 },
    { name: '瑜伽短裙', icon: iconC1688_201904404 }, { name: '运动紧身衣', icon: iconC1688_125292001 }, { name: '体操服、啦啦队服', icon: iconC1688_127882009 }
  ],
  '垂钓用品': [
    { name: '其他垂钓用品', icon: iconC1688_1810 }, { name: '鱼饵', icon: iconC1688_1044674 }, { name: '鱼竿', icon: iconC1688_1044659 }, { name: '鱼钩', icon: iconC1688_1044663 }, { name: '渔线轮', icon: iconC1688_1044661 }, { name: '渔线', icon: iconC1688_1044662 },
    { name: '渔漂、浮标', icon: iconC1688_1044677 }, { name: '钓鱼包', icon: iconC1688_1045354 }, { name: '渔坠', icon: iconC1688_1045353 }, { name: '渔护', icon: iconC1688_1044693 }, { name: '钓鱼服', icon: iconC1688_1048074 }, { name: '探鱼器', icon: iconC1688_125318001 },
    { name: '打窝船', icon: iconC1688_201901704 }, { name: '鱼竿支架', icon: iconC1688_1045355 }, { name: '线组', icon: iconC1688_201925702 }, { name: '抄网', icon: iconC1688_201926001 }, { name: '涉水裤', icon: iconC1688_125396002 }, { name: '钓箱', icon: iconC1688_1044690 },
    { name: '垂钓椅', icon: iconC1688_1044684 }, { name: '抄网杆', icon: iconC1688_201925901 }, { name: '路亚钳', icon: iconC1688_201913506 }, { name: '渔具套装', icon: iconC1688_201908003 }, { name: '鱼桶', icon: iconC1688_201925801 }, { name: '钓鱼伞', icon: iconC1688_125312001 },
    { name: '夜钓灯', icon: iconC1688_125392002 }, { name: '钓鱼服配', icon: iconC1688_1045356 }, { name: '太空豆', icon: iconC1688_201925701 }, { name: '钓鱼帽', icon: iconC1688_125316001 }, { name: '抄网头', icon: iconC1688_201900509 }, { name: '垂钓用品套件', icon: iconC1688_1044694 },
    { name: '钓鱼船', icon: iconC1688_125388002 }, { name: '钓鱼鞋', icon: iconC1688_122208002 }, { name: '捕鱼枪、叉', icon: iconC1688_125400003 }
  ],
  '健身器材用品': [
    { name: '其他健身器材', icon: iconC1688_1033536 }, { name: '拉力器、握力器', icon: iconC1688_1033544 }, { name: '拳击用品', icon: iconC1688_1033543 }, { name: '跳绳', icon: iconC1688_1033540 }, { name: '健腹器', icon: iconC1688_1033547 }, { name: '哑铃', icon: iconC1688_1033542 },
    { name: '踏步机', icon: iconC1688_1033548 }, { name: '单双杠/引体向上器', icon: iconC1688_201901105 }, { name: '负重装备', icon: iconC1688_201924801 }, { name: '跳床', icon: iconC1688_1033541 }, { name: '跑步机', icon: iconC1688_1033549 }, { name: '健身车', icon: iconC1688_1033545 },
    { name: '举重用品', icon: iconC1688_1819 }, { name: '健身路径', icon: iconC1688_1033537 }, { name: '呼拉圈', icon: iconC1688_1033539 }, { name: '划船机', icon: iconC1688_127278001 }, { name: '弹跳球、弹跳鞋、弹跳器', icon: iconC1688_1036804 }, { name: '臂力器', icon: iconC1688_201898703 },
    { name: '甩脂机', icon: iconC1688_1035649 }, { name: '健身椅', icon: iconC1688_1035630 }, { name: '腿部训练器/滑行垫', icon: iconC1688_201908605 }, { name: '组合健身用品', icon: iconC1688_1033538 }, { name: '壶铃', icon: iconC1688_201877901 }, { name: '健身踏板/韵律踏板', icon: iconC1688_201924901 },
    { name: '跳舞毯', icon: iconC1688_1044793 }, { name: '器械减震垫', icon: iconC1688_125476001 }, { name: '椭圆机', icon: iconC1688_201906103 }, { name: '倒立机', icon: iconC1688_201908909 }, { name: '腕力球', icon: iconC1688_201877801 }, { name: '弹力棒/健身棒', icon: iconC1688_201901602 },
    { name: '专业运动飞盘', icon: iconC1688_201901403 }, { name: '扭腰盘', icon: iconC1688_201900303 }, { name: '纵跳摸高器', icon: iconC1688_201917302 }, { name: '智能健身镜', icon: iconC1688_201924701 }
  ],
  '户外服装': [
    { name: '冲锋衣、裤', icon: iconC1688_1048073 }, { name: '迷彩服、军迷服、作训服', icon: iconC1688_1048087 }, { name: '抓绒衣裤', icon: iconC1688_122096002 }, { name: '软壳衣裤', icon: iconC1688_123114001 }, { name: '速干衣裤', icon: iconC1688_1048085 }, { name: '运动户外功能服', icon: iconC1688_123110001 },
    { name: '其他户外服装', icon: iconC1688_1048077 }, { name: '户外休闲衣裤', icon: iconC1688_1048075 }, { name: '户外皮肤衣/防晒衣', icon: iconC1688_122078002 }, { name: '速干t恤', icon: iconC1688_121892001 }, { name: '赛车服', icon: iconC1688_1037037 }, { name: '登山服', icon: iconC1688_121896001 },
    { name: '硬壳冲锋衣', icon: '📦' }, { name: '防晒裤', icon: '📦' }
  ],
  '按摩保健': [
    { name: '保健器具配件', icon: iconC1688_1033340 }, { name: '保健护具', icon: iconC1688_1033344 }, { name: '经络保健器材', icon: iconC1688_1044997 }, { name: '艾灸/艾草/艾条/艾制品', icon: iconC1688_202056705 }, { name: '艾灸器具', icon: iconC1688_202056206 }, { name: '美体瘦身器具', icon: iconC1688_1044996 },
    { name: '托玛琳/托玛琳按摩、保健用品', icon: iconC1688_200924006 }
  ],
  '运动护具': [
    { name: '运动护膝', icon: iconC1688_1033469 }, { name: '组合运动户外护具', icon: iconC1688_1033467 }, { name: '护腰', icon: iconC1688_1033471 }, { name: '护腕', icon: iconC1688_1033472 }, { name: '护踝', icon: iconC1688_1033468 }, { name: '其他运动护具', icon: iconC1688_1033466 },
    { name: '护腿', icon: iconC1688_1033470 }, { name: '护手', icon: iconC1688_1033474 }, { name: '护肩', icon: iconC1688_1033475 }, { name: '体操垫、运动垫子', icon: iconC1688_1033483 }, { name: '护肘', icon: iconC1688_1033473 }, { name: '护头', icon: iconC1688_1033476 }
  ],
  '骑行服配': [
    { name: '骑行面罩', icon: iconC1688_122102003 }, { name: '骑行手套', icon: iconC1688_122128001 }, { name: '其他骑行用品', icon: iconC1688_122126001 }, { name: '骑行头盔', icon: iconC1688_122092004 }, { name: '自行车包', icon: iconC1688_122096004 }, { name: '骑行服', icon: iconC1688_1048082 },
    { name: '骑行背包', icon: iconC1688_122092003 }, { name: '骑行鞋', icon: iconC1688_122124001 }, { name: '袖、腿套、束管带', icon: iconC1688_122108004 }
  ],
  '骑行零件': [
    { name: '自行车装饰', icon: iconC1688_122098003 }, { name: '自行车灯', icon: iconC1688_1042212 }, { name: '自行车修车工具', icon: iconC1688_123184001 }, { name: '自行车轮胎', icon: iconC1688_123866003 }, { name: '鞍座', icon: iconC1688_1036033 }, { name: '其他非机动车配件', icon: iconC1688_1033576 },
    { name: '脚蹬', icon: iconC1688_1036037 }, { name: '自行车码表', icon: iconC1688_122262001 }, { name: '车刹', icon: iconC1688_1036032 }, { name: '车铃', icon: iconC1688_1033587 }, { name: '车轴', icon: iconC1688_1033584 }, { name: '曲柄', icon: iconC1688_1036035 },
    { name: '链条', icon: iconC1688_1036034 }, { name: '车架', icon: iconC1688_1036036 }, { name: '飞轮', icon: iconC1688_1033582 }, { name: '车篮', icon: iconC1688_1033583 }, { name: '调速转把', icon: iconC1688_1033577 }, { name: '自行车轮毂', icon: iconC1688_1036031 },
    { name: '前叉', icon: iconC1688_1033580 }, { name: '辐条', icon: iconC1688_1033581 }, { name: '反光镜', icon: iconC1688_1033585 }, { name: '闸把', icon: iconC1688_1033579 }, { name: '车圈', icon: iconC1688_1033578 }, { name: '减震器', icon: iconC1688_1033586 }
  ],
  '运动休闲服装': [
    { name: '运动裤', icon: iconC1688_1048092 }, { name: '运动、休闲套装', icon: iconC1688_1048095 }, { name: '运动外套', icon: iconC1688_123118001 }, { name: '运动羽绒服', icon: iconC1688_1048101 }, { name: '运动T恤、POLO衫', icon: iconC1688_1048090 }, { name: '运动棉衣', icon: iconC1688_1048099 },
    { name: '运动卫衣', icon: iconC1688_1048096 }, { name: '运动马甲', icon: iconC1688_1048093 }, { name: '运动裙', icon: iconC1688_1048098 }, { name: '速干背心', icon: iconC1688_121806003 }, { name: '运动户外风衣', icon: iconC1688_121868001 }, { name: '其他运动休闲服', icon: iconC1688_1048104 }
  ],
  '游泳用品': [
    { name: '比基尼、分体泳衣', icon: iconC1688_122108001 }, { name: '连体泳衣', icon: iconC1688_337 }, { name: '儿童泳衣', icon: iconC1688_122110001 }, { name: '游泳辅助用品', icon: iconC1688_123122003 }, { name: '泳裤', icon: iconC1688_122094002 }, { name: '三件套泳装', icon: iconC1688_124516001 },
    { name: '游泳圈', icon: iconC1688_1044746 }, { name: '泳帽', icon: iconC1688_1045138 }, { name: '沙滩防晒服', icon: iconC1688_1048310 }, { name: '沙滩裙、沙滩套装', icon: iconC1688_122080003 }, { name: '其他游泳装备', icon: iconC1688_1048032 }, { name: '男式泳衣', icon: iconC1688_123162002 },
    { name: '亲子泳装', icon: iconC1688_123184002 }, { name: '竞速泳衣', icon: '📦' }, { name: '跟屁虫', icon: '📦' }, { name: '近视泳镜', icon: '📦' }, { name: '手臂圈', icon: '📦' }
  ],
  '运动鞋': [
    { name: '跑步鞋', icon: iconC1688_121912001 }, { name: '舞蹈鞋', icon: iconC1688_122102004 }, { name: '篮球鞋', icon: iconC1688_121908001 }, { name: '综合训练鞋、室内健身鞋', icon: iconC1688_121910003 }, { name: '足球鞋', icon: iconC1688_121910002 }, { name: '休闲鞋', icon: iconC1688_202154425 },
    { name: '其它运动鞋', icon: iconC1688_121910004 }, { name: '板鞋', icon: iconC1688_202149833 }, { name: '老爹鞋', icon: iconC1688_202147444 }, { name: '羽毛球鞋', icon: iconC1688_121896002 }, { name: '网球鞋', icon: iconC1688_121894002 }, { name: '乒乓球鞋', icon: iconC1688_121888002 },
    { name: '军迷作训鞋', icon: iconC1688_125470004 }, { name: '童/青少年鞋', icon: iconC1688_125296002 }, { name: '棒球鞋', icon: iconC1688_121884002 }
  ],
  '棋牌、休闲运动': [
    { name: '扑克、桌游牌', icon: iconC1688_1808 }, { name: '麻将', icon: iconC1688_1033524 }, { name: '骰子、筹码', icon: iconC1688_1035652 }, { name: '象棋、围棋', icon: iconC1688_1044717 }, { name: '飞镖', icon: iconC1688_2041 }, { name: '游戏棋', icon: iconC1688_1033525 },
    { name: '其他室内休闲用品', icon: iconC1688_1033523 }, { name: '桌上足球、桌上曲棍球', icon: iconC1688_1044719 }, { name: '筹码箱', icon: iconC1688_1037345 }, { name: '麻将机', icon: iconC1688_201867802 }
  ],
  '足球用品': [
    { name: '足球服', icon: iconC1688_1048026 }, { name: '足球训练辅助用具', icon: iconC1688_122240005 }, { name: '足球', icon: iconC1688_1044835 }, { name: '足球门、足球网', icon: iconC1688_122234005 }, { name: '足球训练背心(分组对抗)', icon: iconC1688_122218008 }, { name: '足球守门员手套', icon: iconC1688_122262002 },
    { name: '足球护腿板', icon: iconC1688_122230007 }, { name: '足球袜', icon: iconC1688_201585403 }, { name: '足球球迷用品', icon: iconC1688_122220006 }, { name: '足球鞋钉', icon: iconC1688_122232008 }, { name: '足球袋', icon: iconC1688_122230008 }, { name: '足球战术板', icon: iconC1688_122228007 }
  ],
  '瑜伽用品': [
    { name: '瑜伽辅助用品', icon: iconC1688_1044718 }, { name: '瑜伽垫', icon: iconC1688_1044714 }, { name: '瑜伽球', icon: iconC1688_1044716 }, { name: '瑜伽拉力带', icon: iconC1688_201914502 }, { name: '泡沫轴', icon: iconC1688_201898204 }, { name: '瑜伽砖', icon: iconC1688_1044715 },
    { name: '瑜伽铺巾', icon: iconC1688_126128001 }, { name: '瑜伽环/瑜伽轮', icon: iconC1688_201900704 }, { name: '普拉提用品', icon: iconC1688_201774202 }, { name: '瑜伽洗鼻器', icon: iconC1688_201925001 }
  ],
  '运动户外辅助用品': [
    { name: '户外防水袋、水袋', icon: iconC1688_121886002 }, { name: '运动帽、头巾', icon: iconC1688_1048301 }, { name: '运动头带', icon: iconC1688_125290001 }, { name: '户外袖套、冰袖', icon: iconC1688_1048304 }, { name: '防雨罩', icon: iconC1688_122198003 }, { name: '体质测试仪器', icon: iconC1688_1044999 },
    { name: '运动手环、颈环、能量环', icon: iconC1688_122224004 }, { name: '运动心率表', icon: iconC1688_122260001 }, { name: '骑马手套', icon: iconC1688_202053417 }, { name: '运动臂包', icon: iconC1688_202152228 }
  ],
  '羽毛球、网球用品': [
    { name: '匹克球拍', icon: iconC1688_202059811 }, { name: '羽毛球拍、网球拍', icon: iconC1688_1044874 }, { name: '球拍手胶、吸汗带', icon: iconC1688_122200007 }, { name: '羽毛球', icon: iconC1688_1044858 }, { name: '网球', icon: iconC1688_1044862 }, { name: '其他网球配件', icon: iconC1688_122246004 },
    { name: '羽毛球服', icon: iconC1688_121846005 }, { name: '网球服', icon: iconC1688_121870001 }, { name: '网球包', icon: iconC1688_122230005 }, { name: '匹克球', icon: iconC1688_202057510 }, { name: '羽毛球网、球柱', icon: iconC1688_122252003 }, { name: '其他羽毛球装备', icon: iconC1688_122260002 },
    { name: '羽毛球包', icon: iconC1688_122230004 }, { name: '网球网、球柱', icon: iconC1688_122258002 }, { name: '避震器', icon: iconC1688_122200008 }, { name: '羽毛球、网球拍线', icon: iconC1688_122206005 }, { name: '羽毛球帽、网球帽', icon: iconC1688_122208005 }, { name: '网球赛事纪念', icon: iconC1688_122240004 }
  ],
  '涉水运动用品': [
    { name: '潜水服', icon: iconC1688_1048083 }, { name: '水上充气床、充气浮排', icon: iconC1688_122134001 }, { name: '潜水用品', icon: iconC1688_2051 }, { name: '脚蹼、手蹼', icon: iconC1688_122084003 }, { name: '游船配件', icon: iconC1688_122116002 }, { name: '浮潜套装', icon: iconC1688_122120002 },
    { name: '漂流船、皮划艇、充气艇', icon: iconC1688_1044748 }, { name: '冲浪、滑水、帆板', icon: iconC1688_1044742 }, { name: '其他水上运动用品', icon: iconC1688_2028 }, { name: '潜水袜', icon: iconC1688_122118002 }, { name: '潜水手套', icon: iconC1688_122118003 }, { name: '桨、舵', icon: iconC1688_122078005 },
    { name: '潜水照明装备', icon: iconC1688_123176001 }, { name: '潜水箱包', icon: iconC1688_122126002 }, { name: '摩托艇', icon: iconC1688_122124002 }, { name: '浆板', icon: iconC1688_201867603 }, { name: '独木舟', icon: iconC1688_122132001 }, { name: '帆船', icon: iconC1688_122086003 },
    { name: '龙舟', icon: iconC1688_122108005 }
  ],
  '运动、武术、球服': [
    { name: '舞蹈服', icon: iconC1688_121890001 }, { name: '武术服', icon: iconC1688_1033486 }, { name: '其他球服', icon: iconC1688_1048024 }, { name: '跆拳道、柔道服', icon: iconC1688_1033485 }, { name: '田径服', icon: iconC1688_1048022 }, { name: '马术服', icon: iconC1688_122204002 },
    { name: '排球服', icon: iconC1688_1048027 }, { name: '运动棒球服', icon: iconC1688_201960601 }
  ],
  '滑雪用品': [
    { name: '滑雪服', icon: iconC1688_122234003 }, { name: '滑雪手套', icon: iconC1688_201611702 }, { name: '滑雪板', icon: iconC1688_1033464 }, { name: '滑雪靴', icon: iconC1688_1033463 }, { name: '滑雪衣裤套装', icon: iconC1688_201920801 }, { name: '滑雪圈', icon: iconC1688_1041589 },
    { name: '滑雪专用包', icon: iconC1688_201920901 }, { name: '滑雪衣', icon: iconC1688_201920701 }, { name: '滑雪头盔/滑雪帽', icon: iconC1688_201913903 }, { name: '滑雪护具', icon: iconC1688_201919302 }, { name: '其他滑雪用品', icon: iconC1688_1033460 }, { name: '滑雪配件', icon: iconC1688_201921001 },
    { name: '滑雪裤', icon: iconC1688_201919603 }, { name: '固定器', icon: iconC1688_1033462 }, { name: '滑雪保养工具', icon: iconC1688_201930104 }, { name: '雪橇板', icon: iconC1688_201916503 }, { name: '滑雪单板', icon: iconC1688_201915102 }, { name: '滑雪双板', icon: iconC1688_201915306 }
  ],
  '高尔夫用品': [
    { name: '高尔夫配件、练习器具', icon: iconC1688_1033456 }, { name: '高尔夫球袋', icon: iconC1688_1031746 }, { name: '高尔夫球', icon: iconC1688_1033459 }, { name: '高尔夫球杆', icon: iconC1688_1033458 }, { name: '高尔夫服', icon: iconC1688_121874001 }, { name: '高尔夫球钉、球TEE', icon: iconC1688_1033454 },
    { name: '高尔夫球车', icon: iconC1688_1033455 }, { name: '高尔夫组合球具', icon: iconC1688_1033457 }
  ],
  '游艺设施': [
    { name: '游泳池', icon: iconC1688_123186001 }, { name: '电玩设备', icon: iconC1688_1045018 }, { name: '组合滑梯', icon: iconC1688_1033559 }, { name: '秋千', icon: iconC1688_1033554 }, { name: '淘气堡', icon: iconC1688_1033557 }, { name: '其他游艺设施', icon: iconC1688_1033550 },
    { name: '碰碰车、卡丁车', icon: iconC1688_1033560 }, { name: '水上游艺设施', icon: iconC1688_1033552 }, { name: '大型户外陆地游乐设备', icon: iconC1688_1033551 }, { name: '攀登架', icon: iconC1688_1033553 }, { name: '跷跷板', icon: iconC1688_1033556 }, { name: '摇摆机', icon: iconC1688_1033558 },
    { name: '游艺转椅', icon: iconC1688_1033555 }
  ],
  '户外鞋': [
    { name: '登山鞋', icon: iconC1688_121896003 }, { name: '溯溪鞋', icon: iconC1688_121914001 }, { name: '战术靴', icon: iconC1688_122246002 }, { name: '其他户外鞋', icon: iconC1688_1043186 }, { name: '徒步鞋', icon: iconC1688_121882003 }, { name: '攀岩鞋', icon: iconC1688_121882004 },
    { name: '越野跑鞋', icon: iconC1688_121882005 }, { name: '减震、充气鞋垫', icon: iconC1688_121914002 }, { name: '高海拔登山靴、攀冰鞋', icon: iconC1688_121886003 }, { name: '营地鞋', icon: iconC1688_121878002 }
  ],
  '户外眼镜': [
    { name: '骑行眼镜、风镜', icon: iconC1688_122652001 }, { name: '泳镜', icon: iconC1688_1044744 }, { name: '滑雪镜、登山镜', icon: iconC1688_1033461 }, { name: '运动眼镜', icon: iconC1688_122658001 }, { name: '军迷、防弹眼镜', icon: iconC1688_122656001 }, { name: '钓鱼眼镜', icon: iconC1688_122634002 },
    { name: '驾驶眼镜', icon: iconC1688_122660001 }
  ],
  '篮球用品': [
    { name: '篮球', icon: iconC1688_1044812 }, { name: '篮球架、球板、球框、球网', icon: iconC1688_122248003 }, { name: '篮球服', icon: iconC1688_121832006 }, { name: '篮球包、篮球袋', icon: iconC1688_122198004 }, { name: '篮球充气设备', icon: iconC1688_122232006 }, { name: '篮球球迷用品', icon: iconC1688_122230006 },
    { name: '篮球战术板', icon: iconC1688_122208006 }
  ],
  '冰鞋、轮滑、滑板': [
    { name: '滑板车', icon: iconC1688_1033503 }, { name: '轮滑、速滑', icon: iconC1688_1044795 }, { name: '暴走鞋', icon: iconC1688_121876001 }, { name: '活力板、滑板', icon: iconC1688_2048 }, { name: '冰鞋', icon: iconC1688_1033465 }
  ],
  '射击、射箭用品': [
    { name: '射击、射箭用品', icon: iconC1688_1821 }
  ],
  '登山、攀岩、攀冰用品': [
    { name: '登山、攀岩、攀冰用品', icon: iconC1688_2053 }
  ],
  '乒乓球用品': [
    { name: '乒乓球', icon: iconC1688_1044865 }, { name: '乒乓球拍', icon: iconC1688_1044875 }, { name: '乒乓球台', icon: iconC1688_1044788 }, { name: '乒乓球网、网架', icon: iconC1688_122196006 }, { name: '乒乓球拍套、包', icon: iconC1688_122218010 }, { name: '乒乓球挡板、底板', icon: iconC1688_122246005 },
    { name: '乒乓套胶、海绵、单胶片', icon: iconC1688_122222003 }, { name: '乒乓球发球机', icon: iconC1688_122218009 }, { name: '乒乓球保养、清洁装备', icon: iconC1688_122230009 }, { name: '其他乒乓球配件', icon: iconC1688_122216006 }, { name: '乒乓球服', icon: iconC1688_122236002 }, { name: '乒乓球捡球器', icon: iconC1688_122268001 }
  ],
  '场地铺设器材': [
    { name: '运动跑道、人造草坪', icon: iconC1688_1033478 }
  ],
  '骑行整车': [
    { name: '儿童自行车', icon: iconC1688_122116001 }, { name: '山地自行车', icon: iconC1688_122098002 }, { name: '平衡车', icon: iconC1688_122082003 }, { name: '折叠自行车', icon: iconC1688_122122001 }, { name: '普通、通勤自行车', icon: iconC1688_122120001 }, { name: '自行车', icon: iconC1688_1204 },
    { name: '公路自行车', icon: iconC1688_122082002 }, { name: '独轮车', icon: iconC1688_122108003 }, { name: '双人、三人自行车', icon: iconC1688_122094003 }, { name: '更多自行车', icon: iconC1688_122092002 }, { name: '死飞自行车', icon: iconC1688_122102002 }, { name: '母子车、亲子车', icon: iconC1688_122118001 },
    { name: 'BMX小轮车', icon: iconC1688_122114001 }, { name: '旅行自行车', icon: iconC1688_122112002 }
  ],
  '裁判、计时、计步用具': [
    { name: '口哨', icon: iconC1688_1044781 }, { name: '秒表、码表、计时器', icon: iconC1688_1044783 }, { name: '记分牌、换人牌、战术板', icon: iconC1688_1044782 }, { name: '计步器', icon: iconC1688_1044784 }, { name: '其他裁判、计时、计步用具', icon: iconC1688_1033477 }
  ],
  '台球用品': [
    { name: '台球配件', icon: iconC1688_1044648 }, { name: '台球桌', icon: iconC1688_1044644 }, { name: '台球', icon: iconC1688_2032 }, { name: '台球杆', icon: iconC1688_1044646 }
  ],
  '拳击、搏击运动': [
    { name: '拳击手套', icon: iconC1688_202158215 }, { name: '拳击沙袋', icon: iconC1688_202149539 }, { name: '速度球/发泄球', icon: iconC1688_202150036 }, { name: '拳击服', icon: iconC1688_202148640 }, { name: '拳击护具', icon: iconC1688_202157913 }, { name: '其他搏击用品', icon: iconC1688_202145950 },
    { name: '拳击擂台', icon: iconC1688_202150446 }, { name: '拳击鞋', icon: iconC1688_202147350 }, { name: '其他武术装备', icon: iconC1688_202153027 }, { name: '拳击头盔', icon: iconC1688_202159316 }, { name: '沙袋架', icon: iconC1688_202156022 }
  ],
  '其他球类用品': [
    { name: '其他球类用品', icon: iconC1688_1044786 }
  ],
  '排球用品': [
    { name: '排球', icon: iconC1688_1044843 }, { name: '排球鞋', icon: iconC1688_121910001 }
  ],
  '田径用品': [
    { name: '田径用品', icon: iconC1688_1828 }
  ],
  '击剑、武术用品': [
    { name: '击剑、武术用品', icon: iconC1688_2027 }
  ],
  '棒垒球、曲棍球用品': [
    { name: '棒球', icon: iconC1688_1044879 }, { name: '棒垒球棍、曲棍球棒', icon: iconC1688_1044881 }, { name: '垒球', icon: iconC1688_1044878 }, { name: '曲棍球', icon: iconC1688_1044880 }
  ],
  '体操用品': [
    { name: '体操用品', icon: iconC1688_1820 }
  ],
  '马术用品': [
    { name: '马术用品', icon: iconC1688_1818 }
  ],
  '球类配套器材': [
    { name: '球网', icon: iconC1688_1044787 }, { name: '其他球类配套器材', icon: iconC1688_1044792 }, { name: '其他发球机', icon: iconC1688_1044791 }, { name: '球柱、球架', icon: iconC1688_1044789 }, { name: '球门、球框', icon: iconC1688_1044790 }
  ],
  '橄榄球、壁球、手球': [
    { name: '橄榄球', icon: iconC1688_1044883 }, { name: '橄榄球服', icon: iconC1688_201890104 }, { name: '手球', icon: iconC1688_1044885 }, { name: '壁球', icon: iconC1688_1044884 }
  ],
  '其他运动休闲用品': [
    { name: '其他运动休闲用品', icon: iconC1688_1814 }
  ],
  '舞蹈、戏剧用品': [
    { name: '舞蹈、戏剧用品', icon: iconC1688_1045017 }
  ],
  '运动装备加工定制': [
    { name: '运动装备加工定制', icon: iconC1688_127394011 }
  ],
  '极限运动用品': [
    { name: '其他极限运动用品', icon: iconC1688_2047 }, { name: '滑翔用品', icon: iconC1688_122114003 }, { name: '蹦极用品', icon: iconC1688_2052 }
  ],
  '运动服饰加工定制': [
    { name: '运动服饰加工定制', icon: iconC1688_126508002 }
  ],
  '保龄球用品': [
    { name: '保龄球配件', icon: iconC1688_1044738 }, { name: '保龄球成套设备', icon: iconC1688_1044736 }, { name: '保龄球', icon: iconC1688_2002 }
  ],
  '库存娱乐休闲产品': [
    { name: '库存娱乐休闲产品', icon: iconC1688_1033452 }
  ],
  '库存体育运动产品': [
    { name: '库存体育运动产品', icon: iconC1688_10538 }
  ],
  '体育运动项目合作': [
    { name: '体育运动项目合作', icon: iconC1688_10539 }
  ],
  '饮水用具': [
    { name: '保温杯', icon: iconC1688_1043766 }, { name: '玻璃杯', icon: iconC1688_125278007 }, { name: '陶瓷杯', icon: iconC1688_125274009 }, { name: '塑料杯', icon: iconC1688_125264016 }, { name: '马克杯', icon: iconC1688_201306809 }, { name: '一次性塑杯', icon: iconC1688_125066002 },
    { name: '保温壶/瓶', icon: iconC1688_1046733 }, { name: '其他杯子', icon: iconC1688_10288 }, { name: '吸管', icon: iconC1688_1041768 }, { name: '杯套/壶套/保温套', icon: iconC1688_201156803 }, { name: '杯盖', icon: iconC1688_201161705 }, { name: '随手杯', icon: iconC1688_201307602 },
    { name: '冷水壶', icon: iconC1688_1046724 }, { name: '牙胶', icon: iconC1688_122200006 }, { name: '奶嘴', icon: iconC1688_1032764 }, { name: '一次性纸杯', icon: iconC1688_125066001 }, { name: '奶瓶', icon: iconC1688_1042957 }, { name: '吸管杯', icon: iconC1688_201158007 },
    { name: '漱口杯', icon: iconC1688_201539102 }, { name: '运动水壶', icon: iconC1688_1046723 }, { name: '奶瓶相关', icon: iconC1688_201310304 }, { name: '不锈钢水壶、鸣音壶', icon: iconC1688_1046727 }, { name: '折叠水袋', icon: iconC1688_125748002 }, { name: '摇摇杯', icon: iconC1688_201354344 },
    { name: '焖烧杯', icon: iconC1688_201270892 }, { name: '奶杯/牛奶杯', icon: iconC1688_201303111 }, { name: '婴幼儿学饮杯', icon: iconC1688_122980005 }, { name: '太空杯', icon: iconC1688_201304407 }, { name: '热水壶/瓶', icon: iconC1688_1046725 }, { name: '水具套装', icon: iconC1688_201302305 },
    { name: '旅行壶', icon: iconC1688_201305110 }, { name: '一次性杯垫、盖', icon: iconC1688_1045278 }, { name: '水素杯', icon: iconC1688_201308309 }, { name: '杯垫', icon: iconC1688_201971804 }, { name: '冰霸杯', icon: '📦' }, { name: '搅拌杯', icon: iconC1688_202028104 },
    { name: '杯子套装/情侣对杯', icon: iconC1688_201303112 }, { name: '喷雾水杯', icon: iconC1688_201357549 }, { name: '隔热杯', icon: iconC1688_201309510 }, { name: '闷茶壶', icon: iconC1688_202042802 }, { name: '户外烧水壶', icon: iconC1688_202046303 }, { name: '防漏杯/密封杯', icon: iconC1688_201310105 },
    { name: '智能水杯', icon: iconC1688_202031908 }, { name: '奶茶杯', icon: '📦' }, { name: '热水瓶及配件', icon: iconC1688_202048402 }, { name: '暖暖杯', icon: iconC1688_202046002 }, { name: '手动榨汁杯', icon: iconC1688_201306304 }, { name: '柠檬杯/雪克杯', icon: iconC1688_201659002 }
  ],
  '餐具': [
    { name: '盘', icon: iconC1688_201356611 }, { name: '保鲜盒、饭盒', icon: iconC1688_1043769 }, { name: '餐垫、杯垫', icon: iconC1688_1043770 }, { name: '碗', icon: iconC1688_1043767 }, { name: '勺、调羹', icon: iconC1688_125752001 }, { name: '果盘、果篮', icon: iconC1688_1048037 },
    { name: '一次性餐盒', icon: iconC1688_201332413 }, { name: '筷子', icon: iconC1688_125740004 }, { name: '西餐刀、叉、勺', icon: iconC1688_1043768 }, { name: '一次性手套', icon: iconC1688_122532003 }, { name: '一次性碗、碟、盘', icon: iconC1688_122574003 }, { name: '碟', icon: iconC1688_201353412 },
    { name: '刀叉勺套装', icon: iconC1688_122320008 }, { name: '喂养餐具', icon: iconC1688_122214006 }, { name: '保温桶/保温提锅', icon: iconC1688_201302809 }, { name: '碗碟盘套装', icon: iconC1688_1037297 }, { name: '一次性刀、叉、勺', icon: iconC1688_201339013 }, { name: '可降解餐具/环保餐具', icon: iconC1688_201306305 },
    { name: '一次性桌布', icon: iconC1688_123608001 }, { name: '酒店摆台', icon: iconC1688_121536009 }, { name: '餐用托盘', icon: iconC1688_201829809 }, { name: '酒店餐具', icon: iconC1688_201305910 }, { name: '一次性餐具套装', icon: iconC1688_125086004 }, { name: '一次性筷子', icon: iconC1688_201331711 },
    { name: '餐盆', icon: iconC1688_201960904 }, { name: '水果叉', icon: iconC1688_125742003 }, { name: '可折叠餐具/便携餐具', icon: iconC1688_201302011 }, { name: '陶瓷餐具套装', icon: iconC1688_201304309 }, { name: '保鲜盖', icon: iconC1688_124262015 }, { name: '其他餐饮用品', icon: iconC1688_10294 },
    { name: '西餐餐具套装', icon: iconC1688_201308708 }, { name: '餐具笼/架', icon: iconC1688_201964603 }, { name: '点心盘', icon: iconC1688_201979304 }, { name: '配菜/备菜盘', icon: iconC1688_201979303 }, { name: '其他酒店餐厨用具', icon: iconC1688_1045276 }, { name: '筷笼架', icon: iconC1688_201979804 },
    { name: '定制餐具', icon: iconC1688_201302213 }, { name: '后厨陶瓷', icon: iconC1688_121548007 }, { name: '厨房吸油纸', icon: iconC1688_201900105 }, { name: '筷子盒', icon: iconC1688_201979902 }, { name: '玻璃餐具套装', icon: iconC1688_201306211 }, { name: '一次性餐垫', icon: iconC1688_201986204 },
    { name: '一次性餐桌用品套装', icon: iconC1688_201981403 }, { name: '手指筷/筷夹', icon: iconC1688_201960407 }, { name: '蒸饭木桶', icon: iconC1688_201982205 }, { name: '扭曲勺', icon: iconC1688_201301309 }, { name: '保鲜碗', icon: iconC1688_202049901 }, { name: '户外餐具套装', icon: iconC1688_202049801 }
  ],
  '厨房工具': [
    { name: '其他厨房小工具', icon: iconC1688_1043777 }, { name: '烹饪勺铲', icon: iconC1688_1032719 }, { name: '冰袋、冰包、野餐包', icon: iconC1688_1031741 }, { name: '砧板、菜板', icon: iconC1688_10299 }, { name: '开瓶器、开罐器', icon: iconC1688_122148001 }, { name: '多功能切菜器', icon: iconC1688_122164001 },
    { name: '刨子、削皮器', icon: iconC1688_122158001 }, { name: '厨房用品配件', icon: iconC1688_1043778 }, { name: '网漏、油格', icon: iconC1688_122620004 }, { name: '保鲜膜', icon: iconC1688_1043773 }, { name: '蒸笼、蒸格', icon: iconC1688_1032725 }, { name: '冰格', icon: iconC1688_122358004 },
    { name: '食物夹', icon: iconC1688_122150002 }, { name: '保鲜袋', icon: iconC1688_201339413 }, { name: '剥蒜器、蒜泥器', icon: iconC1688_122164002 }, { name: '一次性家用铝箔', icon: iconC1688_122596002 }, { name: '食物研磨器', icon: iconC1688_124734032 }, { name: '食物罩', icon: iconC1688_1035991 },
    { name: '杯架、酒杯架', icon: iconC1688_122384003 }, { name: '厨房定时器', icon: iconC1688_122656002 }, { name: '水槽过滤网', icon: iconC1688_201638557 }, { name: '手动榨汁器', icon: iconC1688_122170001 }, { name: '酒漏、油漏', icon: iconC1688_127746003 }, { name: '防烫碗碟夹', icon: iconC1688_125728003 },
    { name: '擀面杖', icon: iconC1688_122322006 }, { name: '揉面垫', icon: iconC1688_201625801 }, { name: '包饺子用具', icon: iconC1688_125748003 }, { name: '核桃夹', icon: iconC1688_127772002 }, { name: '牙签筒', icon: iconC1688_1038547 }, { name: '切果器', icon: iconC1688_127740004 },
    { name: '防油挡板', icon: iconC1688_201515402 }, { name: '剥壳去核器', icon: iconC1688_201619002 }, { name: '洗米筛', icon: iconC1688_122630002 }, { name: '水槽沥水架', icon: iconC1688_201997202 }, { name: '厨房小工具套装', icon: iconC1688_201681513 }, { name: '其他哺育喂养用品', icon: iconC1688_124736042 },
    { name: '黄油盒', icon: iconC1688_201309725 }, { name: '家用水池挡水板', icon: iconC1688_201897001 }, { name: '冰块桶', icon: iconC1688_201220210 }, { name: '保鲜膜切割器', icon: iconC1688_201834302 }, { name: '调料器皿', icon: iconC1688_201902801 }, { name: '雪糕模具', icon: iconC1688_201222008 },
    { name: '手动灌肠器', icon: iconC1688_201835201 }, { name: '敲肉锤', icon: iconC1688_201614305 }, { name: '肉丸制作器', icon: iconC1688_201615903 }, { name: '手动搅拌棒', icon: iconC1688_201626001 }, { name: '饭团模具', icon: iconC1688_201229108 }, { name: '虾蟹工具', icon: iconC1688_201227511 },
    { name: '煎蛋模具', icon: iconC1688_201656402 }, { name: '喂药器', icon: iconC1688_124746023 }, { name: '水龙头延伸器', icon: iconC1688_201975704 }, { name: '撕肉器', icon: iconC1688_201632952 }, { name: '锅刷、碗刷', icon: iconC1688_202045403 }, { name: '切蛋器', icon: iconC1688_201615702 },
    { name: '蒸笼屉布/垫/纸', icon: iconC1688_201975703 }, { name: '水舀/水瓢', icon: iconC1688_201973104 }, { name: '寿司套件', icon: iconC1688_201305703 }, { name: '多功能蔬菜脱水器', icon: iconC1688_201688401 }, { name: '松肉针', icon: iconC1688_201638656 }, { name: '揉面袋', icon: iconC1688_201618903 },
    { name: '调味球', icon: iconC1688_201841605 }, { name: '厨房除冰铲/除霜铲', icon: iconC1688_201955006 }, { name: '开橙器剥橙器', icon: iconC1688_201623902 }, { name: '炉罩', icon: iconC1688_201979805 }, { name: '饭勺', icon: iconC1688_201997702 }, { name: '调料注射器/火鸡针', icon: iconC1688_201866001 },
    { name: '和面板', icon: iconC1688_201998401 }, { name: '解冻板', icon: iconC1688_201312701 }, { name: '杯架', icon: iconC1688_122348007 }, { name: '手动开椰器', icon: iconC1688_201637455 }, { name: '桶装水支架', icon: iconC1688_201972905 }, { name: '猪毛夹', icon: iconC1688_201804005 },
    { name: '手动扯蛋器', icon: iconC1688_201640948 }, { name: '微波炉架/烤箱架', icon: iconC1688_201976606 }, { name: '厨房压嘴/泵头', icon: iconC1688_201972303 }, { name: '虾线刀', icon: iconC1688_201901502 }, { name: '瓜子钳', icon: iconC1688_201625202 }, { name: '按压式饮水器', icon: iconC1688_202050001 },
    { name: '按压嘴', icon: iconC1688_201956009 }, { name: '阿胶糕模具', icon: iconC1688_201649301 }, { name: '野餐篮', icon: iconC1688_202050101 }, { name: '挂肉勾', icon: iconC1688_202043102 }, { name: '转蛋器', icon: iconC1688_202050201 }
  ],
  '烘焙用具': [
    { name: '蛋糕模', icon: iconC1688_1048288 }, { name: '烘焙用纸', icon: iconC1688_125748004 }, { name: '其他烘焙用具', icon: iconC1688_1033562 }, { name: '烘焙量勺量杯', icon: iconC1688_125750004 }, { name: '烘焙烤盘', icon: iconC1688_127762002 }, { name: '裱花嘴、裱花袋、裱花枪', icon: iconC1688_1048289 },
    { name: '饼干模具', icon: iconC1688_201159304 }, { name: '手动打蛋器', icon: iconC1688_122160001 }, { name: '烘焙刮刀', icon: iconC1688_127774003 }, { name: '烘焙套装', icon: iconC1688_121536005 }, { name: '烤垫/烘焙垫', icon: iconC1688_201822203 }, { name: '打蛋盆', icon: iconC1688_201156605 },
    { name: '面包模具', icon: iconC1688_201160005 }, { name: '面粉筛', icon: iconC1688_125730004 }, { name: '巧克力模具', icon: iconC1688_201163304 }, { name: '烘焙转台', icon: iconC1688_201160403 }, { name: '披萨铲', icon: iconC1688_127754003 }, { name: '月饼模具', icon: iconC1688_201217809 },
    { name: '烘焙刮板', icon: iconC1688_201307603 }, { name: '烘焙铲', icon: iconC1688_201310207 }, { name: '蛋清分离器', icon: iconC1688_122634003 }, { name: '蛋挞模具', icon: iconC1688_201658802 }, { name: '甜甜圈模具', icon: iconC1688_201661002 }, { name: '香肠模具', icon: iconC1688_201661501 },
    { name: '鸡蛋仔模具', icon: iconC1688_201661301 }, { name: '烤碗', icon: iconC1688_201819803 }, { name: '花嘴转换器', icon: iconC1688_201303113 }, { name: '雪花酥模具', icon: iconC1688_201661401 }, { name: '电子称量勺/勺子称', icon: iconC1688_202045803 }, { name: '锡纸盘', icon: '📦' },
    { name: '蛋糕上色喷笔', icon: iconC1688_201713701 }
  ],
  '锅、煲': [
    { name: '煎锅、平底锅', icon: iconC1688_122516002 }, { name: '炒锅', icon: iconC1688_122566001 }, { name: '汤锅', icon: iconC1688_122548002 }, { name: '火锅', icon: iconC1688_122570001 }, { name: '锅具套装', icon: iconC1688_122596001 }, { name: '压力锅', icon: '📦' },
    { name: '奶锅', icon: iconC1688_122602001 }, { name: '蒸锅', icon: iconC1688_122536002 }, { name: '砂锅/石锅', icon: iconC1688_122600001 }, { name: '锅盖', icon: iconC1688_122600002 }, { name: '多功能锅', icon: iconC1688_122512005 }, { name: '酒精炉、酒精锅', icon: iconC1688_122598001 },
    { name: '煎蛋锅、迷你锅', icon: iconC1688_122568001 }, { name: '卡式炉', icon: iconC1688_201619402 }, { name: '其他锅具', icon: iconC1688_1043771 }, { name: '陶瓷煲', icon: iconC1688_122516004 }, { name: '锅具可拆卸把手', icon: iconC1688_201981903 }, { name: '野营锅具', icon: iconC1688_122574002 },
    { name: '珐琅锅', icon: iconC1688_201980004 }, { name: '焖烧锅、焖烧壶', icon: iconC1688_125742004 }, { name: '汽锅', icon: iconC1688_201305704 }, { name: '泡面锅', icon: iconC1688_202049302 }, { name: '雪平锅', icon: '📦' }, { name: '学生厨具套装', icon: iconC1688_202042903 },
    { name: '汤桶', icon: '📦' }
  ],
  '茶具': [
    { name: '茶具配件', icon: iconC1688_121532005 }, { name: '茶壶', icon: iconC1688_125750003 }, { name: '茶杯', icon: iconC1688_201305807 }, { name: '茶具套装', icon: iconC1688_1032716 }, { name: '茶叶罐', icon: iconC1688_121540006 }, { name: '旅行茶具', icon: iconC1688_201309511 },
    { name: '茶盘', icon: iconC1688_121550001 }, { name: '茶滤', icon: iconC1688_201302014 }, { name: '盖碗', icon: iconC1688_125740003 }, { name: '功夫茶具', icon: iconC1688_201302412 }, { name: '茶海/公道杯', icon: iconC1688_201308709 }, { name: '茶道/香炉', icon: iconC1688_201981301 },
    { name: '其他茶具', icon: iconC1688_1046722 }, { name: '飘逸杯', icon: iconC1688_201309406 }, { name: '茶宠', icon: iconC1688_125744003 }, { name: '茶宠摆件', icon: iconC1688_201977102 }, { name: '茶托', icon: iconC1688_201307506 }, { name: '茶夹', icon: iconC1688_201302511 },
    { name: '家用煮茶炭炉', icon: iconC1688_201973503 }, { name: '茶匙', icon: iconC1688_201305113 }, { name: '一次性茶具', icon: iconC1688_201960803 }, { name: '茶渣桶', icon: iconC1688_201973505 }, { name: '茶具礼品', icon: iconC1688_202051101 }, { name: '茶席/茶垫', icon: iconC1688_201960903 },
    { name: '壶承', icon: iconC1688_201979802 }, { name: '花草茶具', icon: iconC1688_201310209 }, { name: '建盏', icon: iconC1688_201357622 }, { name: '茶盘排水管', icon: iconC1688_201965504 }, { name: '茶具架', icon: iconC1688_201973603 }, { name: '闻香杯', icon: iconC1688_201306710 },
    { name: '煮茶炭', icon: iconC1688_201973703 }, { name: '冲茶器', icon: iconC1688_201301110 }, { name: '盖置', icon: iconC1688_201971902 }, { name: '提梁壶', icon: iconC1688_201971702 }, { name: '紫砂壶', icon: iconC1688_202047603 }, { name: '隔热板', icon: iconC1688_201971402 }
  ],
  '咖啡具': [
    { name: '咖啡杯', icon: iconC1688_122320009 }, { name: '配套器具', icon: iconC1688_201308707 }, { name: '咖啡壶', icon: iconC1688_122362006 }, { name: '咖啡具套装', icon: iconC1688_122402005 }, { name: '咖啡过滤器', icon: iconC1688_201162403 }, { name: '手摇咖啡机', icon: iconC1688_122636002 },
    { name: '咖啡研磨器、压粉器', icon: iconC1688_201156804 }, { name: '咖啡滤纸', icon: iconC1688_201354315 }, { name: '拉花杯/拉花缸/打奶缸', icon: iconC1688_201162104 }, { name: '咖啡勺', icon: iconC1688_201304914 }, { name: '奶罐', icon: iconC1688_201309605 }, { name: '手冲壶', icon: iconC1688_201955005 },
    { name: '法压壶/滤压壶', icon: iconC1688_201972105 }, { name: '摩卡壶', icon: iconC1688_201955607 }, { name: '打奶器', icon: iconC1688_202042102 }, { name: '咖啡电子秤', icon: iconC1688_202049303 }, { name: '糖缸', icon: iconC1688_201302411 }
  ],
  '酒具': [
    { name: '酒杯', icon: iconC1688_122396006 }, { name: '冰桶、冰夹', icon: iconC1688_1043774 }, { name: '酒具套装', icon: iconC1688_122406005 }, { name: '酒壶', icon: iconC1688_122386003 }, { name: '酒瓶塞', icon: iconC1688_122162001 }, { name: '醒酒器', icon: iconC1688_122364004 },
    { name: '调酒器', icon: iconC1688_122166001 }, { name: '其他酒具', icon: iconC1688_122404004 }, { name: '酒架', icon: iconC1688_122346005 }, { name: '冰酒石', icon: iconC1688_201351814 }, { name: '滤酒器', icon: iconC1688_201349519 }, { name: '分酒器', icon: iconC1688_201830114 },
    { name: '酒塞', icon: iconC1688_201998301 }, { name: '洋酒杯', icon: '📦' }, { name: '温酒器', icon: iconC1688_201657303 }, { name: '酒签', icon: iconC1688_201357118 }, { name: '啤酒杯', icon: '📦' }, { name: '酒提', icon: iconC1688_201356913 },
    { name: '不锈钢冰块', icon: iconC1688_201658403 }, { name: '葡萄酒/红酒杯', icon: '📦' }, { name: '白酒杯', icon: '📦' }, { name: '鸡尾酒杯', icon: '📦' }, { name: '橡木酒具', icon: iconC1688_201965107 }, { name: '滤冰器', icon: iconC1688_201955404 },
    { name: '煮酒器', icon: iconC1688_201355314 }
  ],
  '厨用刀剪具': [
    { name: '磨刀器/石/棒', icon: iconC1688_122620005 }, { name: '刀具套装', icon: iconC1688_125744004 }, { name: '厨用剪刀', icon: iconC1688_127758005 }, { name: '不锈钢厨用刀', icon: iconC1688_1032721 }, { name: '刀架', icon: iconC1688_122322007 }, { name: '水果刀', icon: iconC1688_201161002 },
    { name: '家用菜刀', icon: iconC1688_201161204 }, { name: '奶酪刀', icon: iconC1688_201159508 }, { name: '蔬果刨丝器', icon: iconC1688_201304006 }, { name: '披萨刀', icon: iconC1688_201156806 }, { name: '砍骨刀', icon: iconC1688_201157505 }, { name: '其他刀剪具', icon: iconC1688_201222102 },
    { name: '屠刀', icon: iconC1688_201163203 }, { name: '面包刀', icon: iconC1688_201163404 }, { name: '厨师刀', icon: iconC1688_201161205 }, { name: '陶瓷厨用刀', icon: iconC1688_125740006 }, { name: '铡刀', icon: iconC1688_201996402 }, { name: '牛扒刀', icon: iconC1688_201813603 },
    { name: '刺身刀', icon: iconC1688_201155704 }, { name: '酒店用刀', icon: iconC1688_201160307 }, { name: '通肠刀', icon: iconC1688_201975905 }, { name: '刀套/刀鞘', icon: iconC1688_202045703 }, { name: '西餐刀', icon: iconC1688_201161708 }, { name: '冷冻料理刀', icon: iconC1688_201310206 },
    { name: '磨刀护刀套装', icon: iconC1688_202050102 }
  ],
  '烧烤用具': [
    { name: '烧烤炉', icon: iconC1688_1033567 }, { name: '烧烤架、烧烤网', icon: iconC1688_1033565 }, { name: '其他烧烤用具', icon: iconC1688_125750005 }, { name: '一次性签子', icon: iconC1688_125086003 }, { name: '烧烤盘', icon: iconC1688_1036809 }, { name: '烧烤刷', icon: iconC1688_1044653 },
    { name: '烧烤叉、签', icon: iconC1688_1033564 }, { name: '烧烤炭', icon: iconC1688_201304310 }, { name: '固态酒精', icon: iconC1688_201598504 }, { name: '组合烤具', icon: iconC1688_1033563 }, { name: '竹签子', icon: iconC1688_201572922 }, { name: '多功能野营刀具', icon: iconC1688_1044994 },
    { name: '厨房点火器/打火石/点火棒', icon: iconC1688_201967807 }, { name: '烟熏盒、烟熏篮、烟熏管', icon: iconC1688_201835301 }, { name: '烧烤挡风板', icon: iconC1688_201859303 }, { name: '烧烤用具套装', icon: iconC1688_202041202 }, { name: '卡式炉气罐', icon: iconC1688_202043502 }, { name: '烟熏木屑', icon: iconC1688_201835401 },
    { name: '防火垫', icon: iconC1688_202043304 }, { name: '气罐套/包', icon: iconC1688_202045503 }, { name: '一次性烧烤炉', icon: iconC1688_201977004 }, { name: '烧烤笼', icon: iconC1688_202044503 }, { name: '烧烤垫', icon: iconC1688_202048502 }, { name: '焚火台', icon: iconC1688_201823203 }
  ],
  '收纳防尘': [
    { name: '收纳盒', icon: iconC1688_1043982 }, { name: '收纳袋、收纳包', icon: iconC1688_1036894 }, { name: '收纳篮、置物篮、收纳筐', icon: iconC1688_1036896 }, { name: '收纳箱', icon: iconC1688_121490001 }, { name: '首饰箱、包、袋、盒', icon: iconC1688_1037347 }, { name: '真空压缩袋', icon: iconC1688_1036898 },
    { name: '纸巾盒、纸巾抽、卷纸器', icon: iconC1688_1552 }, { name: '脏衣篮', icon: iconC1688_124194003 }, { name: '收纳柜', icon: iconC1688_1043984 }, { name: '家用购物袋、篮', icon: iconC1688_1033571 }, { name: '衣物防尘罩、袋、套', icon: iconC1688_122326006 }, { name: '储物挂袋', icon: iconC1688_122342007 },
    { name: '饭盒袋', icon: iconC1688_124194004 }, { name: '家用购物车', icon: iconC1688_201340514 }, { name: '化妆品收纳盒', icon: iconC1688_201686602 }, { name: '医药箱', icon: iconC1688_124186005 }, { name: '收纳罐、玻璃密封罐', icon: iconC1688_121552002 }, { name: '被子固定器', icon: iconC1688_201760101 },
    { name: '首饰架、首饰箱、首饰袋', icon: iconC1688_122344003 }, { name: '鞋子收纳架/盒', icon: iconC1688_201308711 }, { name: '收纳瓶', icon: iconC1688_121490005 }, { name: '食物收纳盒', icon: iconC1688_201745202 }, { name: '玩具收纳', icon: iconC1688_201766501 }, { name: '大衣、西服罩', icon: iconC1688_122522002 },
    { name: '桌面收纳盒', icon: '📦' }, { name: '鞋靴罩、袋', icon: iconC1688_122406006 }, { name: '收纳凳、储物凳、收纳桌', icon: iconC1688_121542003 }, { name: '收纳套装', icon: iconC1688_121534005 }, { name: '其他收纳防尘', icon: iconC1688_1036892 }, { name: '收纳洞洞板', icon: iconC1688_201638360 },
    { name: '内衣收纳', icon: iconC1688_201762103 }, { name: '收纳桶', icon: iconC1688_121542002 }, { name: '壁式收纳盒', icon: iconC1688_201305809 }, { name: '牙刷套', icon: iconC1688_122410001 }, { name: '收纳层架', icon: iconC1688_122546002 }, { name: '防水袋', icon: iconC1688_122654001 },
    { name: '胶囊咖啡收纳盒/架', icon: iconC1688_201630960 }, { name: '口红收纳盒', icon: iconC1688_201545015 }, { name: '简易衣橱', icon: iconC1688_122544001 }, { name: '被子压缩袋', icon: '📦' }, { name: '钥匙收纳', icon: iconC1688_201754401 }, { name: '家用收纳推车', icon: iconC1688_202154940 },
    { name: '口红收纳架', icon: iconC1688_201560909 }, { name: '衣物压缩袋', icon: '📦' }, { name: '皂盒', icon: '📦' }, { name: '被子防尘袋', icon: '📦' }, { name: '口红收纳包', icon: iconC1688_201558111 }
  ],
  '家务清洁用具': [
    { name: '家务围裙、袖套', icon: iconC1688_124186006 }, { name: '垃圾袋', icon: iconC1688_1035635 }, { name: '清洁刷、钢丝球', icon: iconC1688_1039274 }, { name: '抹布、百洁布、洗碗巾', icon: iconC1688_121378001 }, { name: '垃圾桶', icon: iconC1688_1032749 }, { name: '马桶清洁贴、垫、套', icon: iconC1688_121498001 },
    { name: '拖把、拖布桶', icon: iconC1688_1032750 }, { name: '家务手套', icon: iconC1688_1035992 }, { name: '家用盆', icon: iconC1688_1043974 }, { name: '海绵擦', icon: iconC1688_1048275 }, { name: '扫把、簸箕', icon: iconC1688_1032751 }, { name: '马桶吸、管道疏通器', icon: iconC1688_1037307 },
    { name: '玻璃清洁器', icon: iconC1688_1037306 }, { name: '其他家务清洁用具', icon: iconC1688_1032739 }, { name: '马桶刷', icon: iconC1688_201560113 }, { name: '除尘掸、桌面扫', icon: iconC1688_1037309 }, { name: '拖把配件', icon: iconC1688_122344007 }, { name: '水桶、水缸', icon: iconC1688_1048038 },
    { name: '奶瓶刷/奶嘴刷', icon: iconC1688_201308705 }, { name: '懒人抹布', icon: iconC1688_201354814 }, { name: '平板拖把', icon: iconC1688_201634547 }, { name: '除尘刷、扫床刷', icon: iconC1688_124742031 }, { name: '家务/地板清洁用具', icon: iconC1688_122268006 }, { name: '痰盂', icon: iconC1688_122410003 },
    { name: '一次性马桶刷', icon: iconC1688_201767402 }, { name: '一次性围裙、袖套', icon: iconC1688_124262002 }, { name: '垃圾夹', icon: iconC1688_201310314 }, { name: '地刮', icon: iconC1688_201694403 }, { name: '垃圾架', icon: iconC1688_122388005 }, { name: '擦地拖鞋', icon: iconC1688_1043955 },
    { name: '纱窗刷', icon: iconC1688_201690503 }, { name: '静电除尘拖把', icon: iconC1688_201710401 }, { name: '缝隙刷', icon: '📦' }, { name: '魔术扫把', icon: '📦' }, { name: '水槽沥水袋', icon: iconC1688_201828601 }, { name: '茶水桶', icon: iconC1688_201802001 },
    { name: '胶棉拖把', icon: '📦' }, { name: '分类垃圾桶', icon: iconC1688_201219909 }, { name: '静电除尘刷', icon: iconC1688_201766401 }, { name: '静电除尘纸', icon: '📦' }, { name: '旋转拖把', icon: '📦' }, { name: '婴儿尿布桶', icon: iconC1688_201309306 },
    { name: '刮刮乐拖把', icon: iconC1688_201628049 }, { name: '拖布', icon: '📦' }, { name: '清洁刷头', icon: '📦' }
  ],
  '整理用具': [
    { name: '收纳整理架、置物架', icon: iconC1688_122312007 }, { name: '衣钩、挂钩、粘钩、钩子', icon: iconC1688_1037029 }, { name: '其他整理用具', icon: iconC1688_122362005 }, { name: '纸巾架', icon: iconC1688_122340005 }, { name: '多层置物架', icon: iconC1688_122554002 }, { name: '门后挂钩', icon: iconC1688_124196002 },
    { name: '洗衣机架', icon: iconC1688_122554001 }, { name: '墙壁挂架', icon: iconC1688_124190020 }, { name: '整理隔板', icon: iconC1688_122358003 }, { name: '双面贴物器、魔力吸盘', icon: iconC1688_122396007 }, { name: '浴室架', icon: iconC1688_122378005 }, { name: '吸盘置物架', icon: iconC1688_122628002 },
    { name: '叠衣板、架', icon: iconC1688_1048040 }, { name: '马桶架', icon: iconC1688_122556001 }, { name: '理线器', icon: '📦' }, { name: '排插固定器', icon: '📦' }
  ],
  '卫浴整理用具': [
    { name: '化妆镜', icon: iconC1688_1035625 }, { name: '沐浴球、浴擦、浴刷、澡巾', icon: iconC1688_1043154 }, { name: '泡脚盆、沐浴桶、折叠浴桶', icon: iconC1688_122558001 }, { name: '卫浴置物架', icon: iconC1688_122356005 }, { name: '耳勺、洁耳器', icon: iconC1688_1043157 }, { name: '剃须刀、除毛器', icon: iconC1688_10320 },
    { name: '肥皂盒、架、网', icon: iconC1688_1043952 }, { name: '浴帘、浴帐', icon: iconC1688_124270013 }, { name: '牙刷架、牙具座', icon: iconC1688_1043953 }, { name: '洗漱包、袋', icon: iconC1688_122324008 }, { name: '其他卫浴洗漱用具', icon: iconC1688_1043954 }, { name: '婴儿浴盆', icon: iconC1688_123860003 },
    { name: '浴室凳', icon: iconC1688_123610001 }, { name: '一次性马桶垫', icon: iconC1688_124262003 }, { name: '拖把架', icon: iconC1688_122362008 }, { name: '厨卫挂钩', icon: iconC1688_122378006 }, { name: '浴帽', icon: iconC1688_1043153 }, { name: '吹风机架', icon: iconC1688_122328009 },
    { name: '儿童座便器', icon: iconC1688_122982012 }, { name: '卫浴套件', icon: iconC1688_1044043 }, { name: '挤牙膏器', icon: iconC1688_1048039 }, { name: '吸盘毛巾架', icon: iconC1688_122638002 }, { name: '浴网、浴兜', icon: iconC1688_123862002 }, { name: '儿童马桶架/梯', icon: iconC1688_201308607 },
    { name: '足浴盆', icon: iconC1688_122344009 }, { name: '吸盘肥皂盒', icon: iconC1688_122638003 }, { name: '洗头帽', icon: iconC1688_123864002 }, { name: '马桶刷架、杯', icon: iconC1688_122406008 }, { name: '浴罩', icon: iconC1688_201303612 }, { name: '洗发杯/水勺', icon: iconC1688_126594003 },
    { name: '浴室洗漱用品套件', icon: iconC1688_201304707 }, { name: '吸盘牙刷筒', icon: iconC1688_122616002 }, { name: '泡脚袋', icon: '📦' }, { name: '儿童防撞条', icon: iconC1688_202156825 }
  ],
  '厨房整理': [
    { name: '厨房置物架', icon: iconC1688_1043775 }, { name: '密封盒、储物罐', icon: iconC1688_122650001 }, { name: '调味盒、调料瓶', icon: iconC1688_1043776 }, { name: '沥水碗架', icon: iconC1688_122308008 }, { name: '油壶', icon: iconC1688_1046729 }, { name: '沥水篮、盆', icon: iconC1688_201160404 },
    { name: '锅盖架', icon: iconC1688_122362007 }, { name: '冰箱收纳盒', icon: iconC1688_201160704 }, { name: '米桶、储米箱', icon: iconC1688_122166002 }, { name: '封口夹', icon: iconC1688_122168001 }, { name: '筷笼', icon: iconC1688_122306010 }, { name: '其他厨房整理用品', icon: iconC1688_10301 },
    { name: '调味架', icon: iconC1688_122354013 }, { name: '微波炉层架', icon: iconC1688_122574001 }, { name: '厨房挂架', icon: iconC1688_1032647 }, { name: '奶粉储存盒/奶粉盒', icon: iconC1688_126572004 }, { name: '锅具收纳架', icon: iconC1688_201752702 }, { name: '饺子收纳盒', icon: iconC1688_202052502 },
    { name: '蛋托', icon: iconC1688_201340215 }, { name: '沥水架、篮、盆', icon: iconC1688_122328010 }
  ],
  '衣物晾晒洗护用具': [
    { name: '衣架', icon: iconC1688_122328006 }, { name: '晾衣架、晾晒架', icon: iconC1688_122406002 }, { name: '粘毛滚、除毛器', icon: iconC1688_122350004 }, { name: '洗衣袋、护洗袋', icon: iconC1688_122382010 }, { name: '衣夹、裤夹、收纳夹子', icon: iconC1688_1043966 }, { name: '晾衣杆、衣叉', icon: iconC1688_122344004 },
    { name: '晾晒篮、晾晒绳、晾晒网', icon: iconC1688_122404003 }, { name: '裤架', icon: iconC1688_201338613 }, { name: '熨烫板', icon: iconC1688_1551 }, { name: '洗衣球', icon: iconC1688_1040248 }, { name: '多头晾衣架', icon: iconC1688_1037326 }, { name: '升降晾衣架', icon: iconC1688_122552001 },
    { name: '其他衣物晾晒、洗护', icon: iconC1688_122382007 }, { name: '搓衣板', icon: iconC1688_1037308 }, { name: '领带架', icon: iconC1688_201344806 }
  ],
  '简易家具': [
    { name: '衣帽架', icon: iconC1688_122570002 }, { name: '鞋架', icon: iconC1688_122540002 }, { name: '折叠床', icon: iconC1688_122938001 }, { name: '懒人沙发', icon: iconC1688_201303605 }, { name: '简易衣柜', icon: iconC1688_122582001 }, { name: '书架', icon: iconC1688_201897201 },
    { name: '搁板、壁架', icon: iconC1688_122572001 }, { name: '室内花架', icon: iconC1688_123612018 }, { name: '多用折叠桌', icon: iconC1688_122576001 }, { name: '折叠椅', icon: iconC1688_122578001 }, { name: '休闲椅/凳', icon: iconC1688_122558003 }, { name: '换鞋凳', icon: iconC1688_121488005 },
    { name: '穿衣镜', icon: iconC1688_201359753 }, { name: '其他架类', icon: iconC1688_122538003 }, { name: '折叠凳', icon: iconC1688_122580001 }, { name: '塑料桌椅', icon: iconC1688_122550002 }, { name: '折叠电脑桌', icon: iconC1688_122522003 }, { name: '简易储物柜', icon: iconC1688_122516003 },
    { name: '简易鞋柜', icon: iconC1688_122540003 }, { name: '落地镜', icon: iconC1688_122936003 }, { name: '层架', icon: iconC1688_1043668 }, { name: '马扎', icon: iconC1688_122570003 }, { name: '红酒储藏架', icon: iconC1688_122570004 }, { name: '置物凳', icon: iconC1688_122548004 },
    { name: 'DIY鞋架、鞋柜', icon: iconC1688_124272013 }
  ],
  '商业、办公家具': [
    { name: '办公椅', icon: iconC1688_1045585 }, { name: '办公柜', icon: iconC1688_1045586 }, { name: '电脑桌', icon: iconC1688_123608023 }, { name: '铁艺/钢木床', icon: iconC1688_122936002 }, { name: '办公桌', icon: iconC1688_1045582 }, { name: '酒吧椅', icon: iconC1688_121494016 },
    { name: '电竞椅', icon: iconC1688_201306205 }, { name: '按摩床', icon: iconC1688_122794007 }, { name: '排椅、等候椅', icon: iconC1688_121496010 }, { name: '升降桌', icon: iconC1688_201770702 }, { name: '办公沙发', icon: iconC1688_1045580 }, { name: '美发椅', icon: iconC1688_121488007 },
    { name: '会议桌', icon: iconC1688_201306504 }, { name: '书桌', icon: iconC1688_201469307 }, { name: '大班桌', icon: iconC1688_1045581 }, { name: '护理床', icon: iconC1688_201306207 }, { name: '办公屏风', icon: iconC1688_1045583 }, { name: '培训桌', icon: iconC1688_201301905 },
    { name: '办公案、台', icon: iconC1688_1046398 }, { name: '培训椅', icon: iconC1688_201309602 }, { name: '酒店家具', icon: iconC1688_201355814 }, { name: '洗头床', icon: iconC1688_122936004 }, { name: '花箱', icon: iconC1688_201355312 }, { name: '娱乐/酒吧/KTV家具', icon: iconC1688_201353218 },
    { name: '美甲台', icon: iconC1688_201348916 }, { name: '讲台', icon: iconC1688_122816001 }, { name: '电竞桌', icon: iconC1688_201623802 }, { name: '药柜', icon: iconC1688_122796005 }, { name: '大班椅', icon: iconC1688_1045584 }, { name: '餐饮/烘焙家具', icon: iconC1688_201357516 },
    { name: '美发镜台', icon: iconC1688_122932002 }, { name: '火锅桌', icon: iconC1688_201357911 }, { name: '电话亭', icon: iconC1688_201355717 }, { name: '适老床', icon: iconC1688_202146739 }, { name: '培训台', icon: iconC1688_201355507 }, { name: '复健椅', icon: iconC1688_201355116 },
    { name: '更衣柜', icon: iconC1688_202062716 }, { name: '琴桌', icon: iconC1688_201352114 }, { name: '接待椅', icon: iconC1688_201351509 }, { name: '网咖桌', icon: iconC1688_201348917 }, { name: '酒吧台', icon: iconC1688_201350112 }, { name: '沙发卡座', icon: iconC1688_201348823 },
    { name: '适老桌椅', icon: iconC1688_202156225 }, { name: '护理屏风', icon: iconC1688_201352214 }
  ],
  '水暖五金': [
    { name: '其他水暖五金', icon: iconC1688_1035354 }, { name: '地漏', icon: iconC1688_1032400 }, { name: '面盆龙头', icon: iconC1688_201162706 }, { name: '花洒套装', icon: iconC1688_201155911 }, { name: '手持花洒', icon: iconC1688_201157507 }, { name: '下水', icon: iconC1688_1035361 },
    { name: '厨用龙头', icon: iconC1688_201160709 }, { name: '花洒软管', icon: iconC1688_1035363 }, { name: '花洒，淋浴器及配件', icon: iconC1688_1035364 }, { name: '水龙头', icon: iconC1688_1035365 }, { name: '水嘴', icon: iconC1688_1035366 }, { name: '浴缸、淋浴龙头', icon: iconC1688_201157013 },
    { name: '三角阀', icon: iconC1688_1035356 }, { name: '快开、阀芯', icon: iconC1688_1035359 }, { name: '快开龙头', icon: iconC1688_201302019 }, { name: '分水器', icon: iconC1688_1035360 }, { name: '暖气片、散热器', icon: iconC1688_1035362 }, { name: '混水阀', icon: iconC1688_1035357 },
    { name: '冲洗阀', icon: iconC1688_1035358 }, { name: '淋浴屏', icon: iconC1688_122320010 }, { name: '阀片', icon: iconC1688_1035355 }
  ],
  '家具五金、配件': [
    { name: '家具五金', icon: iconC1688_1036016 }, { name: '家具拉手', icon: iconC1688_127116002 }, { name: '家具配件', icon: iconC1688_10309 }, { name: '家具合页、铰链', icon: iconC1688_127126002 }, { name: '家具滑轨', icon: iconC1688_127102002 }
  ],
  '客厅家具': [
    { name: '桌类、茶几', icon: iconC1688_1043664 }, { name: '鞋柜', icon: iconC1688_123608017 }, { name: '布艺沙发', icon: iconC1688_201160906 }, { name: '角几/边几', icon: iconC1688_201337003 }, { name: '矮凳', icon: iconC1688_201357248 }, { name: '茶桌、茶台', icon: iconC1688_123608019 },
    { name: '皮艺沙发', icon: iconC1688_201156106 }, { name: '沙发椅', icon: iconC1688_201357048 }, { name: '沙发床', icon: iconC1688_201155907 }, { name: '屏风、隔断类', icon: iconC1688_1043669 }, { name: '电视柜', icon: iconC1688_123618015 }, { name: '实木沙发', icon: iconC1688_201163105 },
    { name: '功能沙发', icon: iconC1688_201302803 }, { name: '其他椅、凳、榻', icon: iconC1688_1043665 }, { name: '脚榻', icon: iconC1688_121492007 }, { name: '博古架', icon: iconC1688_123622019 }, { name: '沙发类', icon: iconC1688_1043663 }, { name: '门厅/玄关/玄关架', icon: iconC1688_201358751 },
    { name: '角柜', icon: iconC1688_201356649 }, { name: '玄关', icon: iconC1688_123618016 }, { name: '炕几', icon: iconC1688_123620019 }, { name: '壁炉架/壁炉柜/暖气罩', icon: iconC1688_201350241 }, { name: '供桌', icon: iconC1688_123618017 }, { name: 'CD架', icon: iconC1688_123612019 },
    { name: '藤/竹沙发', icon: iconC1688_201304909 }, { name: '神龛、佛龛', icon: iconC1688_123620020 }, { name: '圈椅', icon: iconC1688_201360150 }, { name: '罗汉床', icon: iconC1688_123620018 }, { name: '皮布沙发', icon: iconC1688_201354345 }, { name: '根雕家具', icon: iconC1688_201358840 },
    { name: '花窗', icon: iconC1688_123612020 }, { name: '条案', icon: iconC1688_201350367 }, { name: '其他案、台类', icon: iconC1688_1043667 }, { name: '铁艺沙发', icon: iconC1688_201306208 }, { name: '接待桌', icon: iconC1688_201686202 }, { name: '贵妃榻', icon: iconC1688_123616024 },
    { name: '鼓墩、绣墩', icon: iconC1688_123608018 }, { name: '围椅', icon: iconC1688_201355441 }, { name: '交椅', icon: iconC1688_201356348 }
  ],
  '门窗五金': [
    { name: '门窗密封条', icon: iconC1688_124742008 }, { name: '合页、铰链', icon: iconC1688_1032413 }, { name: '拉手', icon: iconC1688_1032414 }, { name: '门碰、门吸', icon: iconC1688_1035375 }, { name: '窗帘配件', icon: iconC1688_1035370 }, { name: '插销', icon: iconC1688_1307 },
    { name: '门窗滑轮', icon: iconC1688_124734015 }, { name: '其他门窗配件', icon: iconC1688_1035367 }, { name: '滑轨', icon: iconC1688_1035374 }, { name: '铁钉', icon: iconC1688_1035368 }, { name: '门窗挂钩', icon: iconC1688_10354 }, { name: '羊眼', icon: iconC1688_1035373 },
    { name: '纱窗、纱门型材', icon: iconC1688_124734013 }, { name: '地弹簧', icon: iconC1688_1035372 }, { name: '门夹', icon: iconC1688_1035371 }, { name: '磁贴、磁条', icon: iconC1688_124736015 }, { name: '铝隔条', icon: iconC1688_124734014 }
  ],
  '锁具': [
    { name: '机械门锁', icon: iconC1688_1033168 }, { name: '密码锁', icon: iconC1688_1032180 }, { name: '挂锁', icon: iconC1688_1033165 }, { name: '家具锁、办公锁', icon: iconC1688_1033166 }, { name: '指纹锁', icon: iconC1688_1033164 }, { name: '锁具配件', icon: iconC1688_1032177 },
    { name: '其他锁具', icon: iconC1688_1033161 }, { name: '自行车锁', icon: iconC1688_1032181 }, { name: '窗锁', icon: iconC1688_1033167 }, { name: '摩托车锁', icon: iconC1688_1032178 }, { name: '箱包锁', icon: iconC1688_1032179 }, { name: 'IC卡锁', icon: iconC1688_1033163 },
    { name: '磁卡锁', icon: iconC1688_1033162 }, { name: '磁力锁', icon: iconC1688_1036845 }
  ],
  '卧室家具': [
    { name: '实木床', icon: iconC1688_122932001 }, { name: '床头柜', icon: iconC1688_122942001 }, { name: '床护栏', icon: iconC1688_124960001 }, { name: '床垫、席梦思', icon: iconC1688_1047945 }, { name: '梳妆台', icon: iconC1688_122934002 }, { name: '衣柜', icon: iconC1688_122938002 },
    { name: '皮艺床', icon: iconC1688_201157707 }, { name: '斗柜', icon: iconC1688_122938004 }, { name: '梳妆凳', icon: iconC1688_121498002 }, { name: '棕榈弹簧床垫', icon: iconC1688_127122003 }, { name: '乳胶弹簧床垫', icon: iconC1688_127132001 }, { name: '床架/床板', icon: iconC1688_201359953 },
    { name: '板式床', icon: iconC1688_122934001 }, { name: '床边桌', icon: iconC1688_201699702 }, { name: '布艺床', icon: iconC1688_122936001 }, { name: '卷包/折叠床垫', icon: iconC1688_201355847 }, { name: '其他床类', icon: iconC1688_1043662 }, { name: '组合衣架', icon: iconC1688_201357047 },
    { name: '其他柜类', icon: iconC1688_1043666 }, { name: '3D床垫', icon: iconC1688_201309905 }, { name: '床尾凳', icon: iconC1688_201356347 }, { name: '智能床', icon: iconC1688_202052913 }, { name: '衣柜床', icon: iconC1688_201354946 }, { name: '飘窗柜', icon: iconC1688_201355941 },
    { name: '记忆棉弹簧床垫', icon: iconC1688_201356055 }, { name: '智能床垫', icon: iconC1688_202062719 }, { name: '拔步床/架子床', icon: iconC1688_201359954 }, { name: '顶箱柜', icon: iconC1688_122938003 }, { name: '其他床榻', icon: iconC1688_121498005 }, { name: '情趣家具', icon: iconC1688_201335610 },
    { name: '圆床垫', icon: iconC1688_201306004 }, { name: '衣箱', icon: iconC1688_201355848 }
  ],
  '卫浴洁具': [
    { name: '其他卫浴洁具及配件', icon: iconC1688_1046401 }, { name: '浴室柜', icon: iconC1688_1046402 }, { name: '浴室镜', icon: iconC1688_122314009 }, { name: '普通马桶', icon: iconC1688_122344008 }, { name: '移动马桶', icon: iconC1688_201861302 }, { name: '台盆/面盆', icon: iconC1688_122366006 },
    { name: '普通马桶盖', icon: iconC1688_122324009 }, { name: '智能马桶', icon: iconC1688_122306012 }, { name: '浴缸', icon: iconC1688_122350007 }, { name: '淋浴房', icon: iconC1688_122324011 }, { name: '蹲便器', icon: iconC1688_122318007 }, { name: '马桶喷枪', icon: iconC1688_201351665 },
    { name: '智能马桶盖', icon: iconC1688_122318006 }, { name: '镜柜/镜台', icon: '📦' }, { name: '小便器', icon: iconC1688_122374011 }, { name: '马桶水箱', icon: iconC1688_122324010 }, { name: '立柱盆', icon: iconC1688_122374012 }, { name: '拖把盆', icon: iconC1688_122340006 },
    { name: '洗衣机组合柜', icon: iconC1688_122404005 }, { name: '浴室柜镜柜组合', icon: iconC1688_201161208 }
  ],
  '厨卫五金': [
    { name: '卫浴扶手', icon: iconC1688_122330012 }, { name: '毛巾环、杆、架', icon: iconC1688_122364007 }, { name: '皂液器、给皂器', icon: iconC1688_122374010 }, { name: '水槽配件', icon: iconC1688_122314008 }, { name: '水槽', icon: iconC1688_1032648 }, { name: '卫浴挂件套件', icon: iconC1688_122358005 },
    { name: '浴室角架', icon: iconC1688_122348008 }, { name: '水槽套装', icon: iconC1688_122330011 }, { name: '拉篮', icon: iconC1688_122384005 }, { name: '其他厨卫五金', icon: iconC1688_1032644 }, { name: '智能毛巾架/浴巾架', icon: iconC1688_202055714 }, { name: '厕纸架', icon: iconC1688_201791901 },
    { name: '肥皂网、架', icon: iconC1688_122342008 }, { name: '壁龛', icon: iconC1688_202052214 }
  ],
  '餐厅家具': [
    { name: '餐椅', icon: iconC1688_121486003 }, { name: '餐桌', icon: iconC1688_123618018 }, { name: '餐边柜', icon: iconC1688_123616025 }, { name: '成套餐桌椅', icon: iconC1688_123610021 }, { name: '手推餐车', icon: iconC1688_123618019 }, { name: '厨房操作台', icon: iconC1688_1032649 },
    { name: '吧台', icon: iconC1688_123608020 }, { name: '酒柜', icon: iconC1688_123620021 }, { name: '卡座', icon: iconC1688_201357368 }, { name: '食堂餐桌椅', icon: iconC1688_201700101 }, { name: '岛台', icon: iconC1688_201693704 }, { name: '电磁炉餐桌', icon: iconC1688_201691602 },
    { name: '奶茶桌', icon: iconC1688_201774701 }, { name: '餐厅沙发', icon: iconC1688_201699801 }, { name: '咖啡桌', icon: iconC1688_201774601 }, { name: '酒吧桌', icon: iconC1688_201693302 }, { name: '龙虾桌', icon: iconC1688_201696002 }, { name: '壁式餐桌', icon: iconC1688_201693703 },
    { name: '上菜桌', icon: iconC1688_201699901 }
  ],
  '儿童家具': [
    { name: '儿童餐椅', icon: iconC1688_122208004 }, { name: '婴儿床', icon: iconC1688_122404001 }, { name: '儿童学习桌椅', icon: iconC1688_122794003 }, { name: '儿童凳', icon: iconC1688_121504007 }, { name: '婴儿摇篮/摇椅', icon: iconC1688_122982004 }, { name: '儿童桌椅', icon: iconC1688_122796001 },
    { name: '儿童书架、柜', icon: iconC1688_122772003 }, { name: '学习桌椅', icon: iconC1688_123616026 }, { name: '儿童床', icon: iconC1688_122942002 }, { name: '儿童沙发', icon: iconC1688_201906401 }, { name: '学校课桌椅', icon: iconC1688_1033129 }, { name: '子母床', icon: iconC1688_122930002 },
    { name: '儿童用餐椅', icon: iconC1688_122774002 }, { name: '儿童摇椅', icon: iconC1688_122744003 }, { name: '儿童柜子', icon: iconC1688_122796002 }, { name: '儿童衣柜', icon: iconC1688_122794002 }, { name: '实木婴儿床', icon: iconC1688_122932003 }, { name: '儿童衣帽架', icon: iconC1688_122798001 },
    { name: '儿童鞋架、柜', icon: iconC1688_122798002 }, { name: '儿童床垫', icon: iconC1688_202152730 }, { name: '儿童床头柜', icon: iconC1688_122934003 }
  ],
  '功能材料': [
    { name: '保温、隔热材料', icon: iconC1688_1038416 }, { name: '隔音、吸声材料', icon: iconC1688_1337 }, { name: '防水、防潮材料', icon: iconC1688_1323 }, { name: '耐火、防火材料', icon: iconC1688_1321 }, { name: '隔热膜', icon: iconC1688_124740039 }
  ],
  '休闲、户外家具': [
    { name: '充气旅行枕', icon: iconC1688_122794006 }, { name: '户外花架', icon: iconC1688_1033757 }, { name: '充气沙发', icon: iconC1688_1032691 }, { name: '户外折叠桌椅', icon: iconC1688_122794005 }, { name: '户外金属桌椅', icon: iconC1688_122800002 }, { name: '摇椅', icon: iconC1688_122744004 },
    { name: '麻将桌', icon: iconC1688_122800001 }, { name: '沙滩椅', icon: iconC1688_121496008 }, { name: '户外伞', icon: iconC1688_124066002 }, { name: '充气床', icon: iconC1688_122796004 }, { name: '藤编桌椅', icon: iconC1688_122772004 }, { name: '户外沙发', icon: iconC1688_201900002 },
    { name: '吊篮', icon: iconC1688_121494015 }, { name: '户外实木桌椅', icon: iconC1688_122794004 }
  ],
  '门、窗': [
    { name: '防撞条', icon: iconC1688_124958001 }, { name: '平开门', icon: iconC1688_1046262 }, { name: '防撞角', icon: iconC1688_124958002 }, { name: '窗纱', icon: iconC1688_1036632 }, { name: '门护栏', icon: iconC1688_124954002 }, { name: '进户门', icon: iconC1688_201303405 },
    { name: '安全门卡', icon: iconC1688_124956002 }, { name: '卷闸门', icon: iconC1688_1046218 }, { name: '平开窗', icon: iconC1688_1046302 }, { name: '卫生间隔断', icon: iconC1688_1037207 }, { name: '推拉门', icon: iconC1688_1046211 }, { name: '伸缩门', icon: iconC1688_1046226 },
    { name: '折叠门', icon: iconC1688_1046214 }, { name: '其他门', icon: iconC1688_1046219 }, { name: '推拉窗', icon: iconC1688_1046304 }, { name: '平移门', icon: iconC1688_1046203 }, { name: '其他窗', icon: iconC1688_1046319 }, { name: '阳光房', icon: iconC1688_1036639 },
    { name: '折叠窗', icon: iconC1688_1046306 }, { name: '订制窗纱', icon: iconC1688_125316002 }, { name: '悬窗', icon: iconC1688_1046303 }, { name: '旋转门', icon: iconC1688_1046216 }, { name: '固定窗', icon: iconC1688_1046305 }
  ],
  '地板': [
    { name: 'PVC地板', icon: iconC1688_201301108 }, { name: 'SPC石塑地板', icon: iconC1688_201598107 }, { name: '地板附件', icon: iconC1688_201609504 }, { name: '木塑地板', icon: iconC1688_201609704 }, { name: '塑料地板', icon: iconC1688_10430 }, { name: '橡胶地板', icon: iconC1688_1035605 },
    { name: '实木地板', icon: iconC1688_10429 }, { name: '钢地板', icon: iconC1688_1044093 }, { name: '实木复合地板', icon: iconC1688_1038127 }, { name: '强化复合地板', icon: iconC1688_201222211 }, { name: '地坪', icon: iconC1688_1036635 }, { name: '其他地板', icon: iconC1688_10434 },
    { name: '竹地板', icon: iconC1688_1032594 }, { name: '地板料', icon: iconC1688_10433 }
  ],
  '管件': [
    { name: '其他管件', icon: iconC1688_1032606 }, { name: '弯头', icon: iconC1688_1032609 }, { name: '三通', icon: iconC1688_1032611 }, { name: '管帽', icon: iconC1688_1032608 }, { name: '法兰', icon: iconC1688_1032607 }, { name: '异径管', icon: iconC1688_1032610 },
    { name: '封头', icon: iconC1688_1047076 }, { name: '补偿器', icon: iconC1688_1036641 }, { name: '四通', icon: iconC1688_1036640 }
  ],
  '景观工程': [
    { name: '集成房屋', icon: iconC1688_10445 }, { name: '景观雕塑', icon: iconC1688_1046739 }, { name: '园艺护栏', icon: iconC1688_1033756 }, { name: '钢结构、膜结构', icon: iconC1688_1338 }, { name: '亭子', icon: iconC1688_1354 }, { name: '喷泉水景', icon: iconC1688_1740 },
    { name: '其他景观材料', icon: iconC1688_1046743 }, { name: '石雕', icon: iconC1688_122458001 }, { name: '景观石', icon: iconC1688_1045485 }, { name: '景观工程项目', icon: iconC1688_1046741 }
  ],
  '装饰线板': [
    { name: '踢脚线、板', icon: iconC1688_1032628 }, { name: '护墙板', icon: iconC1688_1032627 }, { name: '其他装饰线板', icon: iconC1688_1032626 }, { name: '挂镜线', icon: iconC1688_1032629 }, { name: '檐口线脚', icon: iconC1688_1032630 }
  ],
  '木质材料': [
    { name: '木板材', icon: iconC1688_10424 }, { name: '胶合板', icon: iconC1688_201134501 }, { name: '装饰板材', icon: iconC1688_1038386 }, { name: '木塑材料', icon: iconC1688_1039483 }, { name: '木质线材', icon: iconC1688_1032586 }, { name: '中密度纤维板', icon: iconC1688_201134401 },
    { name: '木皮', icon: iconC1688_1032585 }, { name: '原木', icon: iconC1688_10423 }, { name: '其他木质材料', icon: iconC1688_10426 }, { name: '刨花板', icon: iconC1688_201134601 }, { name: '木质型材', icon: iconC1688_10425 }
  ],
  '建筑用粘合剂': [
    { name: '玻璃胶', icon: iconC1688_1032621 }, { name: '其他建筑用粘合剂', icon: iconC1688_1032618 }, { name: '瓷砖胶', icon: iconC1688_1032624 }, { name: '木工胶', icon: iconC1688_1032625 }, { name: '幕墙胶', icon: iconC1688_1032620 }, { name: '金属胶', icon: iconC1688_1032623 },
    { name: '石材胶', icon: iconC1688_1032622 }, { name: '墙纸胶', icon: iconC1688_1032619 }
  ],
  '顶篷材料': [
    { name: '阳篷、雨篷', icon: iconC1688_1036637 }, { name: '阳光板', icon: iconC1688_1037967 }, { name: '阳篷、雨篷撑杆及配件', icon: iconC1688_127902013 }, { name: '石棉瓦', icon: iconC1688_1037966 }, { name: '树脂瓦', icon: '📦' }
  ],
  '背景墙': [
    { name: '墙纸、壁纸', icon: iconC1688_1303 }, { name: '墙布', icon: iconC1688_201306904 }, { name: 'PVC壁纸', icon: iconC1688_127124001 }, { name: '壁画', icon: iconC1688_201232701 }, { name: '软包', icon: iconC1688_201232303 }
  ],
  '瓷砖': [
    { name: '地面砖', icon: iconC1688_1038126 }, { name: '其他瓷砖', icon: iconC1688_10407 }, { name: '瓷砖附件', icon: iconC1688_201607706 }, { name: '内墙砖', icon: iconC1688_1046083 }, { name: '岩板', icon: iconC1688_201608505 }, { name: '外墙砖', icon: iconC1688_1032593 }
  ],
  '石材石料': [
    { name: '沙石、砾石、卵石', icon: iconC1688_10420 }, { name: '板岩、文化石', icon: iconC1688_1032587 }, { name: '花岗岩', icon: iconC1688_10400 }, { name: '大理石', icon: iconC1688_10404 }, { name: '石材养护用品', icon: iconC1688_1032589 }, { name: '石灰、石膏', icon: iconC1688_1309 },
    { name: '人造石', icon: iconC1688_1032588 }, { name: '其他石材石料', icon: iconC1688_10421 }, { name: '砂岩', icon: iconC1688_10419 }
  ],
  '书房家具': [
    { name: '书柜', icon: iconC1688_123620022 }
  ],
  '管道系统': [
    { name: '排水系统', icon: iconC1688_1032633 }, { name: '燃气系统', icon: iconC1688_1032634 }, { name: '通风系统', icon: iconC1688_1036633 }, { name: '管道辅助材料', icon: iconC1688_1032632 }, { name: '上水系统', icon: iconC1688_1032635 }, { name: '冷热水系统', icon: iconC1688_1032636 },
    { name: '其他管道系统', icon: iconC1688_1032631 }
  ],
  '梯类': [
    { name: '楼梯及配件', icon: iconC1688_1032638 }, { name: '电梯及配件', icon: iconC1688_1208 }, { name: '其他梯类及设施', icon: iconC1688_1032637 }
  ],
  '其他家装建材': [
    { name: '壁炉', icon: iconC1688_1036802 }, { name: '家用采暖炉', icon: iconC1688_1046307 }, { name: '信报箱', icon: iconC1688_1353 }, { name: '艺术玻璃', icon: iconC1688_1035774 }, { name: '公寓、花园、别墅', icon: iconC1688_3101 }, { name: '厂房', icon: iconC1688_3107 },
    { name: '商铺、营业房', icon: iconC1688_3106 }, { name: '农场、牧场', icon: iconC1688_3102 }, { name: '其他不动产', icon: iconC1688_3109 }, { name: '写字楼', icon: iconC1688_3105 }
  ],
  '吊顶材料': [
    { name: '集成吊顶', icon: iconC1688_1040691 }, { name: '扣板', icon: iconC1688_1040692 }, { name: '石膏板天花', icon: iconC1688_1037205 }, { name: '轻钢龙骨', icon: iconC1688_1037204 }, { name: '铝天花', icon: iconC1688_1037203 }, { name: '其他吊顶材料', icon: iconC1688_1037202 },
    { name: '矿棉板', icon: iconC1688_1040693 }, { name: '软膜天花', icon: iconC1688_1037206 }, { name: '蜂窝板', icon: iconC1688_202013301 }, { name: '收边条', icon: iconC1688_201220717 }
  ],
  '定制家具': [
    { name: '定制衣柜', icon: iconC1688_122930003 }, { name: '全屋定制', icon: iconC1688_201162007 }, { name: '厨房壁橱、橱柜', icon: iconC1688_1032650 }, { name: '榻榻米', icon: iconC1688_122940001 }, { name: '橱柜台面', icon: iconC1688_122312008 }, { name: '整体厨房', icon: iconC1688_1032645 },
    { name: '吊柜', icon: iconC1688_122330009 }, { name: '其他厨房家具及配件', icon: iconC1688_122374008 }, { name: '餐具柜', icon: iconC1688_122330010 }, { name: '地柜', icon: iconC1688_122398005 }
  ],
  '成套家具': [
    { name: '梳妆台+梳妆凳', icon: iconC1688_201346213 }, { name: '餐桌+餐椅', icon: iconC1688_201334520 }, { name: '茶几+电视柜', icon: iconC1688_201346115 }, { name: '书桌+写字椅', icon: iconC1688_201336218 }, { name: '沙发+茶几', icon: iconC1688_201331325 }, { name: '书桌椅+书柜', icon: iconC1688_201331913 },
    { name: '沙发+茶几+电视柜+角几', icon: iconC1688_201340324 }, { name: '门厅柜+鞋柜', icon: iconC1688_201351057 }, { name: '沙发+角几', icon: iconC1688_201331415 }, { name: '玄关台+门厅柜+衣帽架', icon: iconC1688_201355442 }, { name: '双人床+床头柜+衣柜', icon: iconC1688_201347602 }, { name: '单人床+床头柜+梳妆台+衣柜', icon: iconC1688_201329920 },
    { name: '餐桌椅+餐边柜+酒柜', icon: iconC1688_201331717 }, { name: '子母床+写字桌+衣柜', icon: iconC1688_201345120 }, { name: '双人床+床头柜', icon: iconC1688_201331416 }, { name: '单人床+床头柜', icon: iconC1688_201334916 }, { name: '餐桌椅+餐边柜', icon: iconC1688_201346413 }, { name: '隔断+鞋柜', icon: iconC1688_201358040 },
    { name: '双人床+床头柜+梳妆台', icon: iconC1688_201335117 }, { name: '单人床+床头柜+衣柜', icon: iconC1688_201337119 }, { name: '沙发+茶几+电视柜', icon: iconC1688_201339022 }, { name: '双人床+床头柜+梳妆台+衣柜', icon: iconC1688_201338220 }
  ],
  '其他类型家具': [
    { name: '其他家具', icon: iconC1688_1043671 }, { name: '其他成套家具', icon: iconC1688_1043670 }
  ],
  '建筑项目合作': [
    { name: '建筑项目合作', icon: iconC1688_290313 }
  ],
  '装修及工程': [
    { name: '家庭住宅装修', icon: iconC1688_201135602 }, { name: '办公室装修服务', icon: iconC1688_201135801 }, { name: '商铺装修服务', icon: iconC1688_201135901 }
  ],
  '个护电器': [
    { name: '卷发器、直发器', icon: iconC1688_1043146 }, { name: '电动剃须刀', icon: iconC1688_1047903 }, { name: '电吹风', icon: iconC1688_617 }, { name: '电子美容仪', icon: iconC1688_122702010 }, { name: '理发器', icon: iconC1688_1043147 }, { name: '个护电器配件', icon: iconC1688_124184005 }, { name: '脱毛/剃毛器', icon: iconC1688_1047996 }, { name: '冲牙器', icon: iconC1688_1047905 }, { name: '其他美容仪器', icon: iconC1688_1043187 }, { name: '电动牙刷', icon: iconC1688_1047904 }, { name: '电动磨甲器', icon: iconC1688_201673001 }, { name: '磨脚器', icon: iconC1688_124196011 }, { name: '鼻毛修剪器', icon: iconC1688_124188009 }, { name: '喷雾仪、蒸脸仪、补水仪', icon: iconC1688_122702011 }, { name: '形体矫正器/矫姿用品', icon: iconC1688_122698012 }, { name: '头皮上药器', icon: iconC1688_201833817 }, { name: '瘦脸机/瘦脸工具', icon: iconC1688_122710005 }, { name: '面罩美容仪', icon: iconC1688_201627952 }, { name: '美容导入仪', icon: iconC1688_123698002 }, { name: '毛孔清洁器/黑头仪', icon: iconC1688_122698010 }, { name: '生发仪、护发仪', icon: iconC1688_201276345 }, { name: '其他美体瘦身', icon: iconC1688_121378005 }, { name: '商用美容仪（非医疗器械）', icon: iconC1688_201268187 }, { name: '电动修眉刀', icon: iconC1688_201301708 }, { name: '蜡疗机/手蜡机', icon: iconC1688_201838405 }, { name: '注氧仪', icon: iconC1688_201643601 }, { name: '牙刷消毒器', icon: iconC1688_201307705 }, { name: '美眼仪', icon: iconC1688_123696003 }, { name: '加热帽、焗油帽', icon: iconC1688_1043518 }, { name: '牙齿美白仪/美牙仪', icon: iconC1688_122700011 }, { name: '袪痘仪、袪斑仪', icon: iconC1688_124188010 }, { name: '美颈仪', icon: iconC1688_201689503 }, { name: '洁面仪、洁面刷', icon: iconC1688_122668001 }, { name: '家用点痣仪', icon: iconC1688_201614301 }, { name: '洁牙仪', icon: iconC1688_201775701 }, { name: '润眼仪', icon: iconC1688_201707502 }, { name: '电动搓澡仪', icon: iconC1688_201352854 }, { name: '电动睫毛卷翘器', icon: iconC1688_201700201 }, { name: '洁面仪', icon: iconC1688_122708001 }, { name: '电动丰胸仪', icon: iconC1688_124908003 }, { name: '冰敷仪', icon: iconC1688_201710303 }, { name: '射频仪（非医疗器械）', icon: iconC1688_201863905 }, { name: '铲皮机', icon: iconC1688_201682509 }, { name: '电动美发梳', icon: iconC1688_201308207 }, { name: '护肤美妆镜', icon: iconC1688_201306209 }, { name: '肌肤测试仪', icon: iconC1688_201768402 }, { name: '光子嫩肤仪', icon: iconC1688_201310305 }, { name: '卷发棒', icon: '📦' }, { name: '直发夹板', icon: '📦' }, { name: '电动止痒仪', icon: iconC1688_201879603 }, { name: '电子口腔喷雾器', icon: iconC1688_201791401 }, { name: '面膜机', icon: iconC1688_124186017 }, { name: '电动编发器', icon: iconC1688_201353465 }, { name: '脸部按摩仪', icon: iconC1688_201308304 }
  ],
  '厨房电器': [
    { name: '其他厨房电器', icon: iconC1688_1036627 }, { name: '电热水壶', icon: iconC1688_10060 }, { name: '搅拌机、料理机', icon: iconC1688_612 }, { name: '净水器配件、附件', icon: iconC1688_124186016 }, { name: '电热饭盒', icon: iconC1688_1047890 }, { name: '厨房电器配件', icon: iconC1688_1042452 }, { name: '电火锅', icon: iconC1688_1041225 }, { name: '电饭煲、电饭锅', icon: iconC1688_606 }, { name: '电煮锅', icon: iconC1688_201697203 }, { name: '养生壶、煎药壶', icon: iconC1688_1047271 }, { name: '净水器、净水设备', icon: iconC1688_621 }, { name: '电热杯', icon: iconC1688_122704005 }, { name: '家用食品保鲜机', icon: iconC1688_201304304 }, { name: '榨汁机', icon: iconC1688_122700009 }, { name: '咖啡机', icon: iconC1688_10144 }, { name: '电磁炉', icon: iconC1688_637 }, { name: '家用空气炸锅', icon: iconC1688_201901405 }, { name: '电陶炉', icon: iconC1688_122704006 }, { name: '保温餐桌、保温板', icon: iconC1688_125728004 }, { name: '煮蛋器', icon: iconC1688_639 }, { name: '恒温杯垫', icon: iconC1688_201335230 }, { name: '豆浆机', icon: iconC1688_636 }, { name: '电动打蛋器', icon: iconC1688_122704007 }, { name: '热得快', icon: iconC1688_1036629 }, { name: '自动上水器', icon: iconC1688_201345701 }, { name: '家用电炸锅', icon: iconC1688_121428003 }, { name: '电烤箱', icon: iconC1688_1032729 }, { name: '电压力锅', icon: iconC1688_1043799 }, { name: '电烧烤炉', icon: iconC1688_124256011 }, { name: '电炖锅', icon: iconC1688_1047075 }, { name: '家用破壁机', icon: iconC1688_201699701 }, { name: '微波炉', icon: iconC1688_605 }, { name: '制冰机', icon: iconC1688_124736039 }, { name: '电蒸锅', icon: iconC1688_1047074 }, { name: '家用干果机', icon: iconC1688_201303607 }, { name: '多士炉、三明治机', icon: iconC1688_638 }, { name: '电饼铛、煎烤炉', icon: iconC1688_1036909 }, { name: '茶吧机', icon: iconC1688_201340126 }, { name: '家用冰淇淋机', icon: iconC1688_121430002 }, { name: '原汁机', icon: iconC1688_124256009 }, { name: '家用面条机', icon: iconC1688_124186013 }, { name: '家用电炒锅', icon: iconC1688_201910504 }, { name: '冷饮机', icon: iconC1688_124736038 }, { name: '电热炉', icon: iconC1688_1032780 }, { name: '酸奶机', icon: iconC1688_649 }, { name: '电茶炉、电茶具', icon: iconC1688_123618006 }, { name: '果蔬解毒机、净化机', icon: iconC1688_1036628 }, { name: '多功能料理机', icon: iconC1688_201601307 }, { name: '奶泡机', icon: iconC1688_201309907 }, { name: '家用早餐机', icon: iconC1688_201338903 }, { name: '电动煮茶器', icon: iconC1688_201302507 }, { name: '电热水瓶', icon: iconC1688_1047895 }, { name: '面包机、馒头机', icon: iconC1688_1047884 }, { name: '刨冰机', icon: iconC1688_123646002 }, { name: '碎冰机', icon: iconC1688_124744033 }, { name: '迷你电饭煲', icon: iconC1688_124184004 }, { name: '家用菜馅机', icon: iconC1688_201307105 }, { name: '恒温雪茄柜', icon: iconC1688_201691803 }, { name: '冰箱净化器', icon: iconC1688_201333005 }, { name: '家用电动涮烤锅', icon: iconC1688_201331304 }, { name: '家用榨油机', icon: iconC1688_124196010 }, { name: '家用电蒸笼', icon: iconC1688_201334904 }, { name: '蒸烤一体机', icon: iconC1688_201308208 }, { name: '豆芽机', icon: iconC1688_124256010 }, { name: '智能杀菌筷筒', icon: iconC1688_201306210 }, { name: '鸡蛋杯', icon: iconC1688_122722005 }, { name: '紫砂煲', icon: iconC1688_1047995 }, { name: '家用炒菜机', icon: iconC1688_121372002 }, { name: '刀具除菌机', icon: iconC1688_201339310 }, { name: '消毒刀架', icon: iconC1688_201694303 }, { name: '家用酿酒机', icon: iconC1688_123620010 }, { name: '薄饼机', icon: '📦' }, { name: '电动便携速冷器', icon: iconC1688_201338604 }
  ],
  '两季电器': [
    { name: '暖风机/取暖器', icon: iconC1688_1047984 }, { name: '电热毯、电热垫', icon: iconC1688_1047991 }, { name: 'USB风扇、迷你风扇', icon: iconC1688_1045066 }, { name: '电暖手宝', icon: iconC1688_1047994 }, { name: '迷你电风扇', icon: iconC1688_124194011 }, { name: '其他取暖电器', icon: iconC1688_1048010 }, { name: '电热水袋', icon: iconC1688_121374004 }, { name: '驱虫驱鼠器', icon: iconC1688_619 }, { name: '电热毯', icon: iconC1688_122214003 }, { name: '电子灭蚊器、灭蚊灯', icon: iconC1688_122706007 }, { name: '电热穿戴', icon: iconC1688_201966601 }, { name: '电风扇', icon: iconC1688_1047019 }, { name: '发热垫', icon: iconC1688_124196005 }, { name: '烘鞋器、干鞋器', icon: iconC1688_1041748 }, { name: '暖脚器', icon: iconC1688_1047993 }, { name: '露营风扇', icon: iconC1688_201869404 }, { name: '水暖毯', icon: iconC1688_201336116 }, { name: '空调扇', icon: iconC1688_1047983 }, { name: '对流扇、循环扇', icon: iconC1688_124194010 }, { name: '吊扇', icon: iconC1688_122702007 }, { name: '大功率风扇、工业电风扇', icon: iconC1688_124186015 }, { name: '无叶扇', icon: iconC1688_124186014 }, { name: '灭蚊灯', icon: iconC1688_1032270 }, { name: '户外灭蚊灯/灭蚊器', icon: iconC1688_201859603 }, { name: '电壁炉取暖器', icon: iconC1688_202054405 }, { name: '其他电风扇', icon: iconC1688_124190008 }, { name: '两季电器配件', icon: iconC1688_122702008 }, { name: '其他夏季电器', icon: iconC1688_122722004 }, { name: '塔扇', icon: '📦' }, { name: '暖被机', icon: iconC1688_201338617 }
  ],
  '生活电器': [
    { name: '生活电器配件、附件', icon: iconC1688_121428002 }, { name: '加湿器', icon: iconC1688_624 }, { name: '其他生活电器', icon: iconC1688_1036626 }, { name: '香薰机', icon: iconC1688_124190009 }, { name: '超声波清洁机、蒸汽清洁机', icon: iconC1688_1047979 }, { name: '干衣机', icon: iconC1688_1032809 }, { name: '挂烫机', icon: iconC1688_1047977 }, { name: '空气净化器', icon: iconC1688_613 }, { name: '毛球修剪器', icon: iconC1688_1550 }, { name: '家用抽湿机、除湿机', icon: iconC1688_1041210 }, { name: '家用吸尘器', icon: iconC1688_608 }, { name: '空气净化器配件', icon: iconC1688_123618007 }, { name: '家用扫地机', icon: iconC1688_121430001 }, { name: '便携、手持式吸尘器', icon: iconC1688_124186012 }, { name: '折叠洗衣机', icon: iconC1688_201693603 }, { name: '擦窗机器人', icon: iconC1688_124936001 }, { name: '电动皂液器', icon: iconC1688_10326 }, { name: '饮水机、直饮机', icon: iconC1688_610 }, { name: '电子产品消毒器', icon: iconC1688_201301710 }, { name: '家用除螨机、除螨仪', icon: iconC1688_124188008 }, { name: '智能垃圾桶', icon: iconC1688_201694001 }, { name: '电熨斗', icon: iconC1688_609 }, { name: '沙发/布艺/地毯清洗机', icon: iconC1688_201925601 }, { name: '干手机', icon: iconC1688_643 }, { name: '便携饮水机', icon: iconC1688_201304503 }, { name: '蒸汽拖把', icon: iconC1688_121376003 }, { name: '电动拖把', icon: iconC1688_201684113 }, { name: '提醒器', icon: iconC1688_124954001 }, { name: '蒸汽刷', icon: iconC1688_121374003 }, { name: '洗鞋机', icon: iconC1688_201273557 }, { name: '商用吸尘器', icon: iconC1688_124256008 }, { name: '家用垃圾处理机', icon: iconC1688_647 }, { name: '内衣消毒器', icon: iconC1688_201303305 }, { name: '扫拖吸机器人', icon: iconC1688_201331605 }, { name: '柔巾机', icon: iconC1688_633 }, { name: '智能降温保暖杯', icon: iconC1688_201304106 }, { name: '化妆品冰箱', icon: iconC1688_201354845 }, { name: '台式净饮机', icon: iconC1688_201349937 }, { name: '家用消毒液制造机', icon: iconC1688_201301808 }, { name: '衣物护理机', icon: iconC1688_201661701 }, { name: '除醛机', icon: iconC1688_201331604 }, { name: '电子产品降温器', icon: iconC1688_201335506 }, { name: '智能空调伴侣', icon: iconC1688_201332404 }, { name: '家用消毒棒', icon: iconC1688_201348202 }
  ],
  '影音电器': [
    { name: '收音、录音机', icon: iconC1688_10331 }, { name: '蓝牙音箱', icon: iconC1688_122708008 }, { name: '影音电器配件', icon: iconC1688_1047144 }, { name: '麦克风/话筒', icon: iconC1688_122710004 }, { name: '扩音器', icon: iconC1688_201275550 }, { name: '功放机', icon: iconC1688_124736040 }, { name: 'CD机', icon: iconC1688_121432002 }, { name: '其他音箱', icon: iconC1688_122704009 }, { name: '插卡音箱', icon: iconC1688_122700010 }, { name: '黑胶唱片机', icon: iconC1688_122668004 }, { name: '智能音箱', icon: iconC1688_124952002 }, { name: '其他影音电器', icon: iconC1688_1036631 }, { name: '电视机顶盒', icon: iconC1688_121378004 }, { name: '智能翻译机', icon: iconC1688_201335604 }, { name: '其他音响/设备', icon: iconC1688_1047105 }, { name: '视频机', icon: iconC1688_124744032 }, { name: '碟机', icon: iconC1688_1047133 }, { name: '组合音响', icon: iconC1688_122702009 }, { name: '家庭影院', icon: iconC1688_645 }, { name: '回音壁音箱', icon: iconC1688_122704008 }, { name: '点歌机', icon: iconC1688_201873001 }, { name: '电器连接线', icon: iconC1688_124734038 }, { name: 'K歌宝', icon: iconC1688_201671401 }
  ],
  '保健电器': [
    { name: '电热护膝、护腰、护肩带', icon: iconC1688_123662001 }, { name: '筋膜枪', icon: iconC1688_201306603 }, { name: '按摩枕/颈腰靠垫/坐垫', icon: iconC1688_122698013 }, { name: '按摩足疗机', icon: iconC1688_122702012 }, { name: '其他按摩器材', icon: iconC1688_1031601 }, { name: 'MINI按摩器', icon: iconC1688_122706010 }, { name: '护颈仪/颈椎按摩器', icon: iconC1688_201633768 }, { name: '按摩腰带', icon: iconC1688_122708009 }, { name: '电动刮痧仪', icon: iconC1688_201360240 }, { name: '头部按摩机', icon: iconC1688_122704011 }, { name: '护眼仪', icon: iconC1688_124896001 }, { name: '足浴电器', icon: iconC1688_1047906 }, { name: '电热暖宫带', icon: iconC1688_201610906 }, { name: '电动手部按摩仪', icon: iconC1688_201671501 }, { name: '按摩披肩', icon: iconC1688_122704010 }, { name: '汗蒸箱、桑拿足浴设备', icon: iconC1688_1831 }, { name: '智能睡眠仪', icon: iconC1688_201340503 }, { name: 'EMS按摩器', icon: iconC1688_201857601 }, { name: '按摩椅', icon: iconC1688_122668005 }, { name: '按摩棒/锤', icon: iconC1688_122700012 }, { name: '电动美腿仪', icon: iconC1688_201354545 }, { name: '保健电器配件', icon: iconC1688_121428004 }, { name: '揉腹仪', icon: iconC1688_201884006 }, { name: '电动拔罐器', icon: iconC1688_201834701 }, { name: '桑拿浴箱', icon: iconC1688_124934001 }, { name: '按摩椅垫', icon: iconC1688_122708010 }, { name: '足底理疗/气血循环机', icon: iconC1688_122710006 }, { name: '电动膝盖按摩仪', icon: iconC1688_201693002 }, { name: '电动按摩贴', icon: iconC1688_201891501 }, { name: '瘦身机', icon: iconC1688_124878002 }, { name: '体脂测量仪', icon: iconC1688_124736001 }, { name: '智能艾灸仪', icon: iconC1688_201303406 }, { name: 'USB按摩器', icon: iconC1688_1045060 }, { name: '眼保健仪', icon: iconC1688_1033348 }, { name: '电子瘦身带', icon: iconC1688_122698011 }, { name: '热敷袋', icon: '📦' }, { name: '按摩头盔', icon: '📦' }
  ],
  '大家电': [
    { name: '洗衣机脱水机配件、附件', icon: iconC1688_1047411 }, { name: '燃气灶具', icon: iconC1688_1032733 }, { name: '洗衣机', icon: iconC1688_1047405 }, { name: '空调配件、附件', icon: iconC1688_1047426 }, { name: '抽油烟机', icon: iconC1688_614 }, { name: '烟机灶具配件', icon: iconC1688_122706009 }, { name: '排气、换气扇', icon: iconC1688_640 }, { name: '冰箱配件、附件', icon: iconC1688_1047396 }, { name: '冰箱', icon: iconC1688_1047402 }, { name: '电视机配件、附件', icon: iconC1688_1047394 }, { name: '空调', icon: iconC1688_1047429 }, { name: '电热水龙头', icon: iconC1688_121430003 }, { name: '即热式热水器', icon: iconC1688_122706008 }, { name: '电视', icon: iconC1688_1047424 }, { name: '电视机支架', icon: iconC1688_201866704 }, { name: '浴霸', icon: iconC1688_641 }, { name: '电热水器', icon: iconC1688_122698007 }, { name: '燃气热水器', icon: iconC1688_122698008 }, { name: '消毒柜', icon: iconC1688_616 }, { name: '其他家电配件', icon: iconC1688_124960004 }, { name: '厨卫配件', icon: iconC1688_1035664 }, { name: '其他大家电', icon: iconC1688_124952007 }, { name: '小厨宝', icon: iconC1688_122698009 }, { name: '恒温酒柜', icon: iconC1688_121378003 }, { name: '家用冷柜', icon: iconC1688_121378002 }, { name: '液晶电视', icon: iconC1688_201857605 }, { name: '太阳能热水器', icon: iconC1688_122668003 }, { name: '洗碗机', icon: iconC1688_121372003 }, { name: '迷你冰箱', icon: iconC1688_201692502 }, { name: '烟灶消套装', icon: iconC1688_121432001 }, { name: '壁挂洗衣机', icon: iconC1688_201867502 }, { name: '其他厨卫大件', icon: iconC1688_1041264 }, { name: '冰吧', icon: '📦' }, { name: '家用烘干机', icon: iconC1688_201331305 }, { name: '空气能热水器', icon: iconC1688_122710003 }, { name: '洗烘套装', icon: iconC1688_201861602 }, { name: '充电冰箱', icon: iconC1688_201858303 }, { name: '嵌入式微烤箱', icon: iconC1688_201689104 }, { name: '家用冷箱', icon: iconC1688_201873601 }, { name: '等离子电视', icon: iconC1688_201866303 }, { name: '其他热水器', icon: iconC1688_1047090 }, { name: '激光电视', icon: iconC1688_201862305 }, { name: '嵌入式微波炉', icon: iconC1688_201873101 }
  ],
  '母婴电器': [
    { name: '其他安全防护提醒产品', icon: iconC1688_1043805 }, { name: '消毒器、暖奶器、小家电', icon: iconC1688_1043779 }, { name: '吸鼻器', icon: iconC1688_123868001 }, { name: '婴儿监护器', icon: iconC1688_124956001 }, { name: '电动调奶器', icon: iconC1688_124960002 }, { name: '婴儿理发器', icon: iconC1688_122984007 }, { name: '奶瓶消毒柜', icon: '📦' }
  ],
  '家用医疗电器（器械）': [
    { name: '助听器（器械）', icon: iconC1688_201956504 }, { name: '家用雾化器（器械）', icon: iconC1688_201973001 }, { name: '强脉冲脱毛仪（器械）', icon: iconC1688_201967802 }, { name: '氧疗仪（器械）', icon: iconC1688_201973501 }, { name: '生发仪（器械）', icon: iconC1688_201973203 }, { name: '电疗仪（器械）', icon: iconC1688_201973401 }, { name: '电子理疗贴（器械）', icon: iconC1688_201975701 }, { name: '激光理疗仪（器械）', icon: iconC1688_201973201 }, { name: '康养仪（器械）', icon: iconC1688_201976301 }, { name: '加热蒸熏仪（器械）', icon: iconC1688_201973601 }, { name: '洁牙仪（器械）', icon: iconC1688_201973301 }, { name: '家用美牙仪（器械）', icon: iconC1688_201972701 }, { name: '睡眠仪（器械）', icon: iconC1688_201973701 }, { name: '助讲器（器械）', icon: iconC1688_201973101 }, { name: '护颈仪（器械）', icon: iconC1688_201972602 }
  ],
  '智能家居系统': [
    { name: '智能家居系统', icon: iconC1688_125012004 }
  ],
  '家用电器加工': [
    { name: '家用电器加工', icon: iconC1688_1031833 }
  ],
  '家电项目合作': [
    { name: '家电项目合作', icon: iconC1688_290306 }
  ],
  '手机配件': [
    { name: '手机支架', icon: iconC1688_122308007 }, { name: '蓝牙耳机', icon: iconC1688_1048186 }, { name: '手机保护套', icon: iconC1688_1042207 }, { name: '手机数据线', icon: iconC1688_1034008 }, { name: '移动电源', icon: iconC1688_1046714 }, { name: '手机充电器', icon: iconC1688_1032353 }, { name: '手机保护膜', icon: iconC1688_1033986 }, { name: '其他手机配件', icon: iconC1688_1033997 }, { name: '手机转接头', icon: iconC1688_1034001 }, { name: '数码无线充电器', icon: iconC1688_201618403 }, { name: '手机散热器', icon: iconC1688_201686703 }, { name: '手机自拍杆', icon: iconC1688_123608002 }, { name: '手写笔', icon: iconC1688_1035976 }, { name: '手机专用线控耳机', icon: iconC1688_1034014 }, { name: '蓝牙耳机壳', icon: iconC1688_201345601 }, { name: '蓝牙适配器', icon: iconC1688_1034009 }, { name: '手机电池', icon: iconC1688_1032302 }, { name: '蓝牙自拍器', icon: iconC1688_122704001 }, { name: '手机显示屏', icon: iconC1688_1034003 }, { name: '手机气囊支架', icon: iconC1688_201891901 }, { name: '手机镜头', icon: iconC1688_122390006 }, { name: '手机防尘塞', icon: iconC1688_1047286 }, { name: '手机指环支架', icon: iconC1688_201877707 }, { name: '手机模型', icon: iconC1688_1033998 }, { name: '磁吸支架', icon: '📦' }, { name: 'DIY手机壳', icon: iconC1688_201876701 }, { name: '手机取卡器', icon: iconC1688_122340003 }, { name: '手机投屏器/同屏器', icon: iconC1688_201368501 }, { name: '手机稳定器', icon: iconC1688_201903101 }, { name: 'SIM卡卡套', icon: iconC1688_122310009 }, { name: '手机摄像头', icon: iconC1688_1034011 }, { name: 'SIM卡座', icon: iconC1688_1034007 }, { name: '手机免提设备', icon: iconC1688_1034013 }, { name: '游戏指套', icon: '📦' }, { name: '手机放大屏', icon: iconC1688_201335004 }, { name: '移动电源电芯', icon: iconC1688_124734039 }, { name: '手机按键', icon: iconC1688_1034005 }, { name: '快充数据线', icon: '📦' }, { name: '挂脖支架', icon: '📦' }, { name: '红外线适配器', icon: iconC1688_1034010 }, { name: '拾音节奏器', icon: iconC1688_201891701 }, { name: '一拖三数据线', icon: '📦' }, { name: '快充套装', icon: '📦' }, { name: '手机剪卡器', icon: iconC1688_122312005 }, { name: '高清钢化膜', icon: '📦' }, { name: '透明手机壳', icon: '📦' }, { name: '手机刷卡器', icon: iconC1688_122408001 }, { name: '两轮车手机支架', icon: '📦' }
  ],
  '数码配件': [
    { name: '耳机', icon: iconC1688_10333 }, { name: '数码存储卡', icon: iconC1688_1033285 }, { name: '其他游戏机配件', icon: iconC1688_721 }, { name: '其他数码配件', icon: iconC1688_1037143 }, { name: '游戏手柄', icon: iconC1688_122398004 }, { name: '电源适配器', icon: iconC1688_1033280 }, { name: 'USB HUB', icon: iconC1688_1038633 }, { name: '转接卡、转接线', icon: iconC1688_1033244 }, { name: '游戏机保护壳', icon: iconC1688_122374005 }, { name: '数码音频线', icon: iconC1688_124742026 }, { name: '读卡器', icon: iconC1688_10250 }, { name: '绕线器', icon: iconC1688_122364003 }, { name: '移动硬盘盒', icon: iconC1688_1042865 }, { name: '数码电源线', icon: iconC1688_124740034 }, { name: 'HDMI线', icon: iconC1688_124776004 }, { name: '游戏摇杆', icon: iconC1688_122396005 }, { name: '数码充电器', icon: iconC1688_124740035 }, { name: '视频采集卡', icon: iconC1688_1033245 }, { name: '数码眼镜', icon: iconC1688_726 }, { name: '其他数码线材', icon: iconC1688_124736037 }, { name: '游戏机保护膜', icon: iconC1688_122326005 }, { name: '游戏机充电器', icon: iconC1688_122410004 }, { name: '数码视频线', icon: iconC1688_124734036 }, { name: '游戏方向盘', icon: iconC1688_122354010 }, { name: '电子书保护壳', icon: iconC1688_201888004 }, { name: '数码连接器', icon: iconC1688_124742033 }, { name: '外壳', icon: iconC1688_1037734 }, { name: '充电套装', icon: '📦' }, { name: '耳机清洁笔', icon: iconC1688_201840303 }, { name: '光驱盒', icon: iconC1688_1042866 }, { name: '电视卡、电视盒', icon: iconC1688_1037144 }, { name: '拓展坞', icon: '📦' }, { name: '游戏机卡带', icon: iconC1688_201646201 }, { name: '数码天线', icon: iconC1688_124734049 }
  ],
  '摄影摄像及配件': [
    { name: '运动摄像机配件', icon: iconC1688_123736002 }, { name: '普通数码相机', icon: iconC1688_1032232 }, { name: '迷你相机', icon: iconC1688_123758002 }, { name: '摄影摄像器材', icon: iconC1688_124736049 }, { name: '运动摄影机', icon: iconC1688_123754002 }, { name: '补光灯', icon: iconC1688_201329001 }, { name: '摄影摄像背景', icon: iconC1688_124746028 }, { name: '摄影支架', icon: iconC1688_124824002 }, { name: '摄影摄像灯具', icon: iconC1688_124736050 }, { name: '相机三脚架', icon: iconC1688_123620002 }, { name: '拍立得相机', icon: iconC1688_123754003 }, { name: '数码摄像机', icon: iconC1688_1032231 }, { name: '户外摄影器材', icon: iconC1688_124878003 }, { name: '摄影云台', icon: iconC1688_124824001 }, { name: '相机电池', icon: iconC1688_122374007 }, { name: '相机滤镜', icon: iconC1688_122330006 }, { name: '摄影摄像棚', icon: iconC1688_124744041 }, { name: '微单、单电', icon: iconC1688_122180001 }, { name: '相机清洁用品', icon: iconC1688_122310007 }, { name: '闪光灯', icon: iconC1688_124272012 }, { name: '相机自拍杆', icon: iconC1688_123758001 }, { name: '摄影防潮箱/包', icon: iconC1688_124774003 }, { name: '相机背带、腕带', icon: iconC1688_124746029 }, { name: '其他相机配件', icon: iconC1688_122364002 }, { name: '相机镜头盖', icon: iconC1688_122378004 }, { name: '相机充电器', icon: iconC1688_122328008 }, { name: '转接环、转接筒', icon: iconC1688_122346004 }, { name: '宠物摄像机', icon: iconC1688_123736003 }, { name: '相机防水壳、套', icon: iconC1688_124740037 }, { name: '水下相机', icon: iconC1688_123756002 }, { name: '相机镜头', icon: iconC1688_122182001 }, { name: '相机屏幕贴膜', icon: iconC1688_122320005 }, { name: '镜头罩/袋', icon: iconC1688_124812004 }, { name: '相机手柄', icon: iconC1688_122320006 }, { name: 'GoPro配件', icon: iconC1688_124824003 }, { name: '潜水摄影配件', icon: iconC1688_124810003 }, { name: '浮力棒', icon: iconC1688_123760001 }, { name: '快门线', icon: iconC1688_122382008 }, { name: '遮光罩', icon: iconC1688_124744045 }, { name: '单反相机', icon: iconC1688_122178001 }, { name: '相机贴纸', icon: iconC1688_124744042 }, { name: '相机眼罩', icon: iconC1688_124746030 }, { name: '相机取景器', icon: iconC1688_122388004 }, { name: '水下摄影灯', icon: iconC1688_124812003 }, { name: '相机电源线', icon: iconC1688_124810004 }, { name: '观景器', icon: iconC1688_124824004 }, { name: '摄影灯臂', icon: iconC1688_124810002 }, { name: '直播电视屏', icon: iconC1688_201360840 }
  ],
  '智能设备': [
    { name: '智能手表表带', icon: iconC1688_124810006 }, { name: '智能手表', icon: iconC1688_121624001 }, { name: '智能眼镜', icon: iconC1688_123758003 }, { name: '智能防丢器', icon: iconC1688_123650001 }, { name: '智能手环', icon: iconC1688_123756001 }, { name: '智能设备配件', icon: iconC1688_123760004 }, { name: '智能摄像头', icon: iconC1688_124908002 }, { name: '智能手表保护壳/套', icon: iconC1688_124810005 }, { name: '智能戒指', icon: iconC1688_123752003 }, { name: '智能语音设备', icon: iconC1688_124736033 }, { name: '智能遥控器', icon: iconC1688_123648002 }, { name: '智能安防监控', icon: iconC1688_124582001 }, { name: '智能设备数据线', icon: iconC1688_124776006 }, { name: '智能网络设备', icon: iconC1688_1037157 }, { name: '其他智能设备', icon: iconC1688_123752004 }, { name: '儿童智能穿戴设备', icon: iconC1688_123754005 }, { name: '3C智能机器人', icon: iconC1688_124824005 }, { name: '智能跟踪器', icon: iconC1688_123752002 }, { name: '智能耳机', icon: iconC1688_123860004 }, { name: '智能标签、名片', icon: iconC1688_123754004 }, { name: '老人智能穿戴设备', icon: iconC1688_123736007 }, { name: '智能家教机', icon: iconC1688_124740027 }, { name: '智能手环腕带', icon: iconC1688_124776005 }, { name: '智能影音', icon: iconC1688_124580001 }, { name: '智能触碰设备', icon: iconC1688_124740028 }, { name: '智能排插', icon: iconC1688_124744043 }, { name: '头戴式显示设备', icon: iconC1688_123754006 }, { name: '智能眼罩', icon: iconC1688_124906001 }, { name: '智能报警器', icon: iconC1688_124746027 }, { name: '智能手镯', icon: iconC1688_123756003 }, { name: '智能设备充电器', icon: iconC1688_124810007 }, { name: '4G智能设备', icon: iconC1688_201133701 }, { name: '智能安防监控配件', icon: iconC1688_124746022 }, { name: '智能夹子', icon: iconC1688_124904002 }, { name: '智能插座', icon: iconC1688_124734030 }, { name: '智能手表贴膜', icon: iconC1688_124806003 }, { name: '智能路由器', icon: iconC1688_124744046 }, { name: '儿童电话手表', icon: '📦' }, { name: '智能摄像机', icon: iconC1688_124744047 }, { name: '智能肌肤测试仪', icon: iconC1688_123736006 }, { name: '智能计步器', icon: iconC1688_123760002 }, { name: '智能钱包', icon: iconC1688_123736005 }, { name: '智能头箍', icon: iconC1688_123758004 }, { name: '智能按摩贴', icon: iconC1688_124902001 }, { name: '保健穿戴设备', icon: iconC1688_123760003 }, { name: '智能项链', icon: iconC1688_123736004 }
  ],
  '数码产品': [
    { name: 'U盘', icon: iconC1688_1033286 }, { name: '掌上游戏机', icon: iconC1688_122314006 }, { name: '移动硬盘', icon: iconC1688_1033287 }, { name: '家用游戏机', icon: iconC1688_122312006 }, { name: '网络播放器', icon: iconC1688_724 }, { name: '录音笔', icon: iconC1688_1032781 }, { name: '其他数码产品', icon: iconC1688_1032782 }, { name: '数码相框', icon: iconC1688_725 }, { name: '数码摄像头', icon: iconC1688_1032230 }, { name: 'MP3', icon: iconC1688_1032233 }, { name: 'MP4', icon: iconC1688_720 }, { name: '便携式DVD', icon: iconC1688_1032783 }, { name: '电子书', icon: iconC1688_3414 }, { name: '3D数码眼镜', icon: iconC1688_124000001 }, { name: 'PDA', icon: iconC1688_704 }, { name: 'VR/AR一体游戏机', icon: iconC1688_201897101 }, { name: '体感游戏机', icon: iconC1688_122396003 }, { name: '数码视频盒子', icon: iconC1688_201208902 }, { name: '模拟器游戏机', icon: iconC1688_201877207 }, { name: '飞行器', icon: iconC1688_201367402 }
  ],
  '电脑外设产品': [
    { name: '鼠标垫', icon: iconC1688_10258 }, { name: '光电鼠标', icon: iconC1688_1033261 }, { name: '键盘', icon: iconC1688_10252 }, { name: '电脑支架', icon: iconC1688_124810009 }, { name: '电脑清洁用品', icon: iconC1688_1036495 }, { name: '键鼠套装', icon: iconC1688_1033259 }, { name: '电脑网线', icon: iconC1688_124736032 }, { name: '其他电脑相关用品', icon: iconC1688_10255 }, { name: '键盘配件', icon: iconC1688_201771102 }, { name: '头戴式耳机', icon: iconC1688_201775101 }, { name: '无线键鼠', icon: iconC1688_124734050 }, { name: '其他鼠标、键盘', icon: iconC1688_1033258 }, { name: '键帽', icon: iconC1688_201877505 }, { name: '耳机支架', icon: iconC1688_201769103 }, { name: '鼠标脚垫、脚贴', icon: iconC1688_1037142 }, { name: '电脑水晶头', icon: iconC1688_124734047 }, { name: '键盘手托', icon: iconC1688_201902901 }, { name: '机械鼠标', icon: iconC1688_1033263 }, { name: '键盘支架', icon: iconC1688_201769802 }, { name: '防辐用品', icon: iconC1688_1033288 }, { name: '电竞周边外设', icon: iconC1688_201335003 }, { name: '视保屏', icon: iconC1688_1033290 }, { name: '电脑网络线', icon: iconC1688_124742037 }, { name: '电脑播放器', icon: iconC1688_201204104 }
  ],
  '苹果专用配件': [
    { name: 'iPhone保护套', icon: iconC1688_1046694 }, { name: 'airpods耳机壳', icon: iconC1688_201891801 }, { name: 'iPad保护套', icon: iconC1688_121504002 }, { name: 'iPhone贴膜', icon: iconC1688_1046695 }, { name: 'Macbook保护套', icon: iconC1688_121490007 }, { name: 'airtag保护套/壳', icon: iconC1688_201895701 }, { name: 'AppleWatch表带', icon: iconC1688_124270010 }, { name: 'AppleWatch护套', icon: iconC1688_124592001 }, { name: '其他苹果配件', icon: iconC1688_1046696 }, { name: 'Macbook贴膜', icon: iconC1688_121494005 }, { name: 'AppleWatch贴膜', icon: iconC1688_124590001 }, { name: 'iPad贴膜', icon: iconC1688_121486005 }, { name: '苹果系列套装', icon: iconC1688_201896802 }
  ],
  '电脑硬件及配件': [
    { name: '电脑线材', icon: iconC1688_1038217 }, { name: '光驱、刻录机', icon: iconC1688_1033249 }, { name: '其他电脑配件', icon: iconC1688_1037153 }, { name: '液晶显示器', icon: iconC1688_1033256 }, { name: '散热器', icon: iconC1688_10248 }, { name: '固态硬盘', icon: iconC1688_1040820 }, { name: '机械硬盘', icon: iconC1688_10244 }, { name: 'UPS电源', icon: iconC1688_709 }, { name: '内存', icon: iconC1688_10245 }, { name: '主板', icon: iconC1688_10246 }, { name: '显卡', icon: iconC1688_1033247 }, { name: '其他电脑线材', icon: iconC1688_124740030 }, { name: 'CRT显示器', icon: iconC1688_1033257 }, { name: '机箱', icon: iconC1688_10249 }, { name: '声卡', icon: iconC1688_1033246 }, { name: 'PC电源', icon: iconC1688_723 }, { name: '软驱', icon: iconC1688_1033253 }, { name: '服务器配件', icon: iconC1688_1037194 }, { name: '其他显示器', icon: iconC1688_1033254 }, { name: 'CPU', icon: iconC1688_10243 }, { name: '磁盘阵列', icon: iconC1688_1041274 }
  ],
  '网络设备': [
    { name: '路由器', icon: iconC1688_1033282 }, { name: '转换器、切换器', icon: iconC1688_1033279 }, { name: '3G/4G上网卡读卡器', icon: '📦' }, { name: '无线网卡', icon: iconC1688_1037156 }, { name: '中继器', icon: iconC1688_1033278 }, { name: '光纤设备', icon: iconC1688_1033270 }, { name: '网卡', icon: iconC1688_1033283 }, { name: '信号放大器', icon: iconC1688_123648001 }, { name: '网络机柜', icon: iconC1688_1033276 }, { name: '其他无线网络设备', icon: iconC1688_1033272 }, { name: '网络光纤跳线', icon: iconC1688_124734048 }, { name: '其他网络设备、配件', icon: iconC1688_1033269 }, { name: '无线AP', icon: iconC1688_1037155 }, { name: '无线网络监控设备', icon: iconC1688_124740033 }, { name: '网络测试设备', icon: iconC1688_1033271 }, { name: '光纤接收器', icon: iconC1688_124734046 }, { name: '网络集线器', icon: iconC1688_1033281 }, { name: '数码网络交换机', icon: iconC1688_124736054 }, { name: '视频分配器', icon: iconC1688_124740036 }, { name: '数码传输交换设备', icon: iconC1688_124736053 }, { name: 'Modem', icon: iconC1688_10254 }, { name: '随身WIFI', icon: '📦' }, { name: '网络存储', icon: iconC1688_1037141 }, { name: '电脑电子线', icon: iconC1688_124742034 }, { name: '电脑集成电路', icon: iconC1688_124736052 }, { name: '电力猫', icon: iconC1688_1037152 }, { name: '数码电话线', icon: iconC1688_124810008 }, { name: '语音/传真网关', icon: iconC1688_1033274 }, { name: '网络工程', icon: iconC1688_719 }
  ],
  '手机饰品': [
    { name: '手机挂绳', icon: iconC1688_1044131 }, { name: '手机挂件', icon: iconC1688_1033991 }, { name: '其他手机饰品', icon: iconC1688_1044137 }, { name: '手机袋', icon: iconC1688_1031742 }, { name: '手机贴纸', icon: iconC1688_1044132 }, { name: '手机擦', icon: iconC1688_1044133 }, { name: '手机座', icon: iconC1688_1044134 }, { name: '手机防滑垫', icon: iconC1688_1038748 }
  ],
  '平板电脑配件': [
    { name: '平板电脑保护套', icon: iconC1688_1046689 }, { name: '平板电脑支架', icon: iconC1688_121928005 }, { name: '平板电脑外接键盘', icon: iconC1688_1046691 }, { name: '平板电脑保护膜', icon: iconC1688_122388007 }, { name: '其他平板电脑配件', icon: iconC1688_1046692 }, { name: '平板电脑数据线', icon: iconC1688_122356004 }, { name: '平板电脑充电器', icon: iconC1688_122390008 }, { name: '电容笔', icon: '📦' }
  ],
  '手机通讯': [
    { name: '对讲机', icon: iconC1688_50906 }, { name: '智能手机', icon: iconC1688_50903 }, { name: '非智能手机', icon: iconC1688_1033984 }, { name: '二手手机', icon: iconC1688_201809201 }
  ],
  '电脑整机': [
    { name: '平板电脑', icon: iconC1688_1042047 }, { name: '工控电脑产品', icon: iconC1688_10242 }, { name: '笔记本电脑', icon: iconC1688_702 }, { name: '电脑一体机', icon: iconC1688_1037158 }, { name: '台式机', icon: iconC1688_701 }, { name: '迷你电脑', icon: iconC1688_124736031 }, { name: '数码广告机', icon: iconC1688_124744031 }, { name: '服务器、工作站', icon: iconC1688_703 }, { name: '电脑触控产品', icon: iconC1688_124734037 }, { name: '多媒体一体机', icon: iconC1688_124744044 }, { name: '触碰一体机', icon: iconC1688_124742035 }, { name: '上网本、超极本', icon: iconC1688_10256 }, { name: '准系统', icon: iconC1688_1037159 }, { name: '其他整机、服务器', icon: iconC1688_1037193 }, { name: '电脑监视器', icon: iconC1688_124734045 }
  ],
  '笔记本电脑配件': [
    { name: '笔记本散热器', icon: iconC1688_1042209 }, { name: '笔记本电源适配器', icon: iconC1688_1037150 }, { name: '其他笔记本配件', icon: iconC1688_1037147 }, { name: '笔记本键盘保护膜', icon: iconC1688_1036496 }, { name: '笔记本屏幕保护膜', icon: iconC1688_1037151 }, { name: '笔记本电池', icon: iconC1688_1037149 }, { name: '笔记本外壳膜', icon: iconC1688_124736055 }, { name: '笔记本电脑锁', icon: iconC1688_1033289 }, { name: '笔记本键盘', icon: iconC1688_1037148 }
  ],
  '直播设备及配件': [
    { name: '直播专用支架', icon: iconC1688_201629264 }, { name: '直播声卡套装', icon: iconC1688_201626851 }, { name: '直播提词器', icon: iconC1688_201632450 }
  ],
  'AR / VR 头显设备配件': [
    { name: 'AR / VR头戴', icon: iconC1688_202054803 }, { name: 'AR / VR头显保护壳', icon: iconC1688_202051902 }, { name: 'AR / VR头显支架', icon: iconC1688_202054202 }, { name: 'AR / VR头显保护膜', icon: iconC1688_202055803 }, { name: 'AR / VR头显散热器', icon: iconC1688_202058801 }
  ],
  '库存/二手电脑': [
    { name: '库存电脑产品', icon: iconC1688_10270 }
  ],
  '电脑项目合作': [
    { name: '电脑项目合作', icon: iconC1688_1033238 }
  ],
  '居家布艺': [
    { name: '靠垫/抱枕/抱枕被', icon: iconC1688_1031729 }, { name: '沙发垫/沙发套/沙发巾', icon: iconC1688_1046965 }, { name: '餐桌布艺/桌布/椅套', icon: iconC1688_1031735 }, { name: '坐垫/椅垫/美臀垫', icon: iconC1688_1046964 }, { name: '家用防尘罩', icon: iconC1688_1031734 }, { name: '桌旗', icon: iconC1688_121192037 }, { name: '抱枕套', icon: iconC1688_127880014 }, { name: '餐垫、餐巾', icon: iconC1688_1047274 }, { name: '香包/香囊', icon: iconC1688_201395201 }, { name: '挂毯/壁毯', icon: iconC1688_122176001 }, { name: '布艺绣品', icon: iconC1688_122374004 }, { name: '午睡枕', icon: iconC1688_201358947 }, { name: '十字绣及工具配件', icon: iconC1688_201301608 }, { name: '飘窗垫', icon: iconC1688_122374003 }, { name: '布艺纸巾盒', icon: iconC1688_124272008 }, { name: '野餐垫、防潮垫', icon: iconC1688_122486001 }, { name: '其他布艺软装', icon: iconC1688_10143 }, { name: '刺绣套件', icon: iconC1688_201304132 }, { name: '万能盖巾', icon: iconC1688_201308825 }, { name: '遥控器套', icon: iconC1688_122154002 }, { name: '开关套', icon: iconC1688_122172001 }, { name: '装饰布', icon: iconC1688_10140 }, { name: '布艺工艺品', icon: iconC1688_1044183 }
  ],
  '地毯地垫': [
    { name: '地垫', icon: iconC1688_127880013 }, { name: '家用地毯', icon: iconC1688_407 }, { name: '商用地毯', icon: iconC1688_127870015 }, { name: '组合地垫', icon: iconC1688_125300001 }
  ],
  '套件类': [
    { name: '四件套', icon: iconC1688_122206003 }, { name: '床罩、床笠、床裙', icon: iconC1688_1031731 }, { name: '三件套', icon: iconC1688_122202003 }, { name: '床单、被单', icon: iconC1688_10135 }, { name: '枕套', icon: iconC1688_1031730 }, { name: '被套', icon: iconC1688_1031732 }, { name: '多件套', icon: iconC1688_10137 }
  ],
  '枕芯类': [
    { name: '记忆枕', icon: iconC1688_122234002 }, { name: 'U型枕', icon: iconC1688_122232002 }, { name: '纤维枕', icon: iconC1688_122218003 }, { name: '功能枕', icon: iconC1688_127866023 }, { name: '其他枕芯', icon: iconC1688_122220003 }, { name: '乳胶枕', icon: iconC1688_122238002 }, { name: '花草枕', icon: iconC1688_10136 }, { name: '羽绒枕', icon: iconC1688_122210004 }, { name: '蚕丝枕', icon: iconC1688_122242001 }, { name: '艾草枕', icon: '📦' }
  ],
  '被芯类': [
    { name: '纤维被', icon: iconC1688_122224003 }, { name: '其他被芯', icon: iconC1688_10134 }, { name: '棉花被', icon: iconC1688_122236001 }, { name: '蚕丝被', icon: iconC1688_122210003 }, { name: '羽绒被', icon: iconC1688_122234001 }, { name: '棉胎', icon: iconC1688_122982006 }, { name: '羊毛被、羊绒被', icon: iconC1688_122206004 }, { name: '驼毛被、驼绒被', icon: iconC1688_122382005 }, { name: '蚕丝光胎', icon: iconC1688_122986005 }, { name: '其他被胎', icon: iconC1688_122982007 }
  ],
  '毛巾、面巾': [
    { name: '毛巾', icon: iconC1688_1043473 }, { name: '毛巾套装', icon: iconC1688_127872013 }, { name: '方巾、中巾', icon: iconC1688_127902020 }, { name: '婴童毛巾、浴巾、毛巾被', icon: iconC1688_121190023 }, { name: '毛巾礼盒装', icon: iconC1688_122212002 }, { name: '纱布毛浴巾', icon: iconC1688_122216005 }
  ],
  '窗帘门帘及配件': [
    { name: '门帘、小窗帘', icon: iconC1688_1043542 }, { name: '布艺窗帘', icon: iconC1688_10142 }, { name: '成品窗帘', icon: iconC1688_127866022 }, { name: '窗帘杆/罗马杆', icon: iconC1688_127880015 }, { name: '布艺窗纱', icon: iconC1688_124262010 }, { name: '窗帘绑带', icon: iconC1688_201308409 }, { name: '百叶窗帘', icon: iconC1688_124262011 }, { name: '窗帘扣', icon: iconC1688_201306405 }, { name: '卷帘', icon: iconC1688_127900014 }, { name: '其他窗帘配件', icon: iconC1688_127912019 }, { name: '其他窗帘', icon: iconC1688_124270009 }, { name: '帘钩', icon: iconC1688_122406004 }, { name: '珠帘/挂帘', icon: iconC1688_201301206 }, { name: '电动窗帘整体套装', icon: iconC1688_201235906 }, { name: '竹窗帘', icon: iconC1688_124270008 }, { name: '蜂巢帘', icon: '📦' }, { name: '全屋窗帘套餐', icon: iconC1688_201311301 }
  ],
  '毯类': [
    { name: '绒毯', icon: iconC1688_122332003 }, { name: '其他毛毯、绒毯', icon: iconC1688_10133 }, { name: '线毯', icon: iconC1688_122246003 }, { name: '法兰绒毯', icon: iconC1688_127872012 }, { name: '针织毯', icon: iconC1688_127868023 }, { name: '毛巾毯', icon: iconC1688_122194004 }, { name: '羊毛毯、羊绒毯', icon: iconC1688_122240002 }, { name: '袖毯', icon: iconC1688_122250001 }, { name: '竹纤维毯', icon: iconC1688_122252001 }, { name: '拉舍尔毯', icon: iconC1688_127870017 }, { name: '珊瑚绒毯', icon: iconC1688_127884011 }, { name: '蚕丝毯、真丝毯', icon: iconC1688_122246001 }
  ],
  '贴饰': [
    { name: '墙贴', icon: iconC1688_1038129 }, { name: '玻璃贴', icon: iconC1688_124734005 }, { name: '镜面贴', icon: iconC1688_201309205 }, { name: '马桶贴', icon: iconC1688_201309404 }, { name: '开关贴', icon: iconC1688_127886021 }, { name: '电脑贴', icon: iconC1688_127902018 }, { name: '衣柜贴', icon: iconC1688_127914016 }
  ],
  '功能毛巾': [
    { name: '擦车巾', icon: iconC1688_122256001 }, { name: '擦手巾', icon: iconC1688_122220005 }, { name: '干发巾、干发帽', icon: iconC1688_1043477 }, { name: '运动巾', icon: iconC1688_122228005 }, { name: '手巾/手帕', icon: iconC1688_1043475 }, { name: '美容美发用巾', icon: iconC1688_122214005 }, { name: '枕巾', icon: iconC1688_1043476 }, { name: '冰凉巾', icon: iconC1688_124736012 }, { name: '茶巾', icon: iconC1688_122214004 }, { name: '胸套毛巾', icon: iconC1688_127924021 }, { name: '抗菌毛巾', icon: iconC1688_127884013 }
  ],
  '装饰框架': [
    { name: '相框、画框', icon: iconC1688_1031953 }, { name: '其他装饰框架', icon: iconC1688_1031950 }, { name: '框饰配件', icon: iconC1688_1747 }, { name: '镜框', icon: iconC1688_1035623 }
  ],
  '钟': [
    { name: '闹钟、台钟', icon: iconC1688_124284001 }, { name: '挂钟、壁钟、墙贴钟', icon: iconC1688_124280002 }, { name: '计时器、定时器', icon: iconC1688_124278002 }, { name: '钟配件', icon: iconC1688_124280003 }, { name: '座钟、立钟、落地钟', icon: iconC1688_124284002 }, { name: '其他钟', icon: iconC1688_121314001 }
  ],
  '装饰画、挂画': [
    { name: '钻石画、皮画', icon: iconC1688_122352005 }, { name: '现代装饰画', icon: iconC1688_122496001 }, { name: 'DIY/数字油画', icon: iconC1688_127882015 }, { name: '工艺画', icon: iconC1688_1037894 }, { name: '油画', icon: iconC1688_1037292 }, { name: '国画', icon: iconC1688_1037293 }, { name: '书法', icon: iconC1688_1037294 }, { name: '其他字画', icon: iconC1688_1037291 }, { name: '版画', icon: iconC1688_127902019 }
  ],
  '浴巾、浴袍、浴裙、沙滩巾': [
    { name: '浴巾、沙滩巾', icon: iconC1688_1043474 }, { name: '浴袍', icon: iconC1688_1047282 }, { name: '浴裙', icon: iconC1688_127884012 }, { name: '连帽浴巾、斗篷浴巾', icon: iconC1688_127924020 }
  ],
  '婴童家纺': [
    { name: '婴童枕芯', icon: iconC1688_121190021 }, { name: '孕妇枕', icon: iconC1688_122224006 }, { name: '婴童抱毯、毛毯', icon: iconC1688_121186016 }, { name: '睡袋、防踢被', icon: iconC1688_122200004 }, { name: '婴童床品套件', icon: iconC1688_121188019 }, { name: '婴童蚊帐', icon: iconC1688_121190024 }, { name: '婴童抱被、被芯', icon: iconC1688_121190022 }, { name: '婴童床垫', icon: iconC1688_121188021 }, { name: '婴童席、推车席', icon: iconC1688_121186017 }, { name: '床围', icon: iconC1688_121188020 }, { name: '其他婴童床品', icon: iconC1688_121190028 }, { name: '婴儿枕', icon: iconC1688_122442001 }, { name: '婴儿床品套件', icon: iconC1688_122436002 }
  ],
  '床垫床褥': [
    { name: '化纤床垫', icon: iconC1688_122406003 }, { name: '榻榻米床垫', icon: iconC1688_201306505 }, { name: '海绵床垫', icon: iconC1688_122228003 }, { name: '乳胶床垫', icon: iconC1688_122254001 }, { name: '功能床垫', icon: iconC1688_122224005 }, { name: '记忆床垫', icon: iconC1688_122410002 }, { name: '其他床垫', icon: iconC1688_10307 }, { name: '羊毛/羊羔绒床垫', icon: iconC1688_122390005 }, { name: '羽绒/羽毛床垫', icon: iconC1688_122310008 }
  ],
  '一次性巾类': [
    { name: '一次性洗脸巾', icon: iconC1688_201155004 }, { name: '一次性浴巾', icon: iconC1688_201153906 }, { name: '压缩毛巾', icon: iconC1688_122258001 }
  ],
  '创意摆件': [
    { name: '摆件支架/底座', icon: iconC1688_201309519 }, { name: '装饰托盘', icon: iconC1688_201222112 }, { name: '电视柜摆件', icon: iconC1688_201304610 }, { name: '装饰果盘', icon: iconC1688_201231203 }, { name: '装饰器皿', icon: iconC1688_201220812 }, { name: '客厅落地摆件', icon: iconC1688_201307313 }, { name: 'DIY家饰', icon: iconC1688_122320007 }, { name: '空中吊饰', icon: iconC1688_127876018 }, { name: '照片墙', icon: iconC1688_127868020 }, { name: '酒吧装饰摆件', icon: iconC1688_201304115 }
  ],
  '夏凉品类': [
    { name: '蚊帐、床幔', icon: iconC1688_1031728 }, { name: '夏凉被', icon: iconC1688_123090001 }, { name: '毛巾被', icon: iconC1688_122238001 }, { name: '冰丝席', icon: iconC1688_122216004 }, { name: '藤席', icon: iconC1688_122192002 }, { name: '竹席', icon: iconC1688_122238003 }, { name: '草席', icon: iconC1688_122238004 }, { name: '其他凉席', icon: iconC1688_1031727 }, { name: '乳胶凉席', icon: iconC1688_201306707 }, { name: '枕席/枕片', icon: iconC1688_122324006 }, { name: '夏凉枕', icon: iconC1688_127868021 }, { name: '牛皮席', icon: iconC1688_122198002 }, { name: '麻将席', icon: iconC1688_122192003 }, { name: '竹纤维席', icon: iconC1688_122192004 }, { name: '亚麻席', icon: iconC1688_122234004 }
  ],
  '酒店布草': [
    { name: '酒店毛巾、浴巾', icon: iconC1688_121190026 }, { name: '酒店床品套件', icon: iconC1688_121186019 }, { name: '酒店椅套', icon: iconC1688_121186020 }, { name: '酒店桌布、台布、桌裙', icon: iconC1688_121190027 }, { name: '床旗、床尾巾', icon: iconC1688_121188024 }, { name: '酒店床垫、保护垫', icon: iconC1688_121188023 }, { name: '地巾', icon: iconC1688_122232004 }, { name: '酒店浴袍', icon: iconC1688_121192036 }, { name: '酒店装饰布草', icon: iconC1688_121186021 }
  ],
  '壁饰': [
    { name: '壁挂、壁饰', icon: iconC1688_122460001 }, { name: '背景软包', icon: iconC1688_122306009 }
  ],
  '创意类毛巾': [
    { name: '蛋糕毛巾、造型毛巾', icon: iconC1688_122196003 }, { name: '礼品、广告毛巾', icon: iconC1688_122200003 }, { name: '其他巾类', icon: iconC1688_122228004 }, { name: '变色毛巾、创意毛巾', icon: iconC1688_122218005 }, { name: '真丝毛巾、蚕丝毛巾', icon: iconC1688_122228006 }
  ],
  '婚庆家纺': [
    { name: '情侣、婚庆毛巾', icon: iconC1688_121186018 }, { name: '婚庆床品套件', icon: iconC1688_121188022 }, { name: '婚庆抱枕', icon: iconC1688_121190025 }, { name: '婚庆浴巾', icon: iconC1688_122216002 }, { name: '婚庆毛毯', icon: iconC1688_122220002 }, { name: '婚庆被芯', icon: iconC1688_121192035 }
  ],
  '床上用品加工定制': [
    { name: '床上用品加工定制', icon: iconC1688_127142003 }
  ],
  '窗帘加工定制': [
    { name: '窗帘加工定制', icon: iconC1688_127186001 }
  ],
  '其他床上用品': [
    { name: '其他床上用品', icon: iconC1688_10138 }
  ],
  '毛巾、巾类加工定制': [
    { name: '毛巾、巾类加工定制', icon: iconC1688_127160002 }
  ],
  '中巾': [
    { name: '中巾', icon: iconC1688_122254002 }
  ],
  '家居软饰加工定制': [
    { name: '家居软饰加工定制', icon: iconC1688_127146002 }
  ],
  '家居用品项目合作': [
    { name: '家居用品项目合作', icon: iconC1688_290315 }
  ],
  '女士包袋': [
    { name: '女士单肩包', icon: iconC1688_201554511 }, { name: '女士斜挎包', icon: iconC1688_201580619 }, { name: '女士手提包', icon: iconC1688_201548714 }, { name: '托特包', icon: iconC1688_201960405 }, { name: '腋下包', icon: iconC1688_201972802 }, { name: '晚宴包', icon: iconC1688_125730001 }, { name: '小方包', icon: iconC1688_201967404 }, { name: '女士手拿包', icon: iconC1688_201549914 }, { name: '水桶包', icon: iconC1688_201960406 }, { name: '女士胸包、腰包', icon: iconC1688_201349001 }, { name: '真皮女包', icon: iconC1688_124020001 }, { name: '波士顿包', icon: '📦' }, { name: '邮差包', icon: '📦' }, { name: '牛津布女包', icon: iconC1688_125748006 }, { name: '马鞍包', icon: '📦' }, { name: '牛角包', icon: '📦' }, { name: '其他时尚女包', icon: iconC1688_124676002 }, { name: 'PU女包', icon: iconC1688_124734004 }, { name: '帆布女包', icon: iconC1688_124022001 }, { name: '草编包', icon: iconC1688_126506003 }, { name: 'pvc女包', icon: iconC1688_126450003 }
  ],
  '双肩背包': [
    { name: '休闲背包', icon: iconC1688_201976403 }, { name: '女士双肩包', icon: iconC1688_201555914 }, { name: '商务背包', icon: iconC1688_201996001 }, { name: '通用双肩背包', icon: iconC1688_122220001 }, { name: '妈咪包', icon: iconC1688_125742001 }, { name: '学生背包', icon: '📦' }, { name: '减负双肩包', icon: '📦' }, { name: '抽绳背包', icon: '📦' }, { name: '护脊双肩包', icon: '📦' }, { name: '智能背包', icon: '📦' }, { name: '卷顶包', icon: '📦' }
  ],
  '化妆箱包': [
    { name: '化妆包', icon: iconC1688_125740001 }, { name: '化妆箱', icon: iconC1688_125728002 }
  ],
  '旅行包、旅行袋': [
    { name: '旅行包、旅行袋', icon: iconC1688_122216001 }
  ],
  '运动包': [
    { name: '运动背包', icon: iconC1688_10282 }, { name: '运动腰包、配件包', icon: iconC1688_121900001 }, { name: '登山、徒步包', icon: iconC1688_1048305 }, { name: '户外迷彩、军迷包', icon: iconC1688_121904001 }, { name: '运动挎包、挂包', icon: iconC1688_121870002 }, { name: '手臂包', icon: iconC1688_124514002 }, { name: '其他包配用品', icon: iconC1688_1048309 }, { name: '户外防水包、防水箱', icon: iconC1688_121902001 }, { name: '游泳收纳包', icon: '📦' }, { name: '露营包', icon: '📦' }, { name: '干湿分离包', icon: '📦' }
  ],
  '钱包': [
    { name: '零钱包', icon: iconC1688_122206002 }, { name: '女士钱包', icon: iconC1688_1031751 }, { name: '男士钱包', icon: iconC1688_126398002 }
  ],
  '箱包配件': [
    { name: '包带', icon: iconC1688_127324003 }, { name: '包挂件', icon: iconC1688_127296004 }, { name: '其他箱包配件', icon: iconC1688_10284 }, { name: '插扣', icon: iconC1688_201170620 }, { name: '行李牌', icon: iconC1688_201152918 }, { name: '行李带', icon: iconC1688_201170918 }, { name: '万向轮', icon: iconC1688_201153801 }, { name: '手把', icon: iconC1688_201150903 }, { name: '扣锁', icon: iconC1688_201148203 }, { name: '拉杆', icon: iconC1688_201153103 }, { name: '底座配件', icon: iconC1688_201149803 }, { name: '拎环', icon: iconC1688_201160201 }, { name: '箱包挂锁', icon: iconC1688_201153901 }, { name: '固定锁', icon: iconC1688_201152303 }, { name: '海关锁', icon: iconC1688_201153701 }, { name: '箱包相关配件', icon: iconC1688_127492003 }
  ],
  '男士包袋': [
    { name: '男士斜挎包', icon: iconC1688_124746002 }, { name: '男士胸包', icon: iconC1688_124744007 }, { name: '男士单肩包', icon: iconC1688_121660001 }, { name: '男士腰包', icon: iconC1688_124744008 }, { name: '男士公文包', icon: iconC1688_1037361 }, { name: '男士手提包', icon: iconC1688_124736007 }, { name: '男士手拿包', icon: iconC1688_124744006 }, { name: '男士托特包', icon: '📦' }
  ],
  '旅行箱': [
    { name: '旅行箱', icon: iconC1688_10283 }
  ],
  '功能小包': [
    { name: '卡包卡套', icon: iconC1688_1045062 }, { name: '证件包', icon: iconC1688_1037379 }, { name: '钥匙包', icon: iconC1688_122232001 }
  ],
  '学生书包': [
    { name: '小学书包', icon: iconC1688_1031750 }, { name: '中大学生书包', icon: iconC1688_201560009 }, { name: '幼儿园书包', icon: iconC1688_201553108 }, { name: '拉杆书包', icon: iconC1688_126128003 }, { name: '其他学生包袋', icon: iconC1688_1033086 }, { name: '书包', icon: iconC1688_126150001 }, { name: '减负书包', icon: '📦' }, { name: '护脊书包', icon: '📦' }
  ],
  '电脑包包': [
    { name: '手提电脑包', icon: iconC1688_201550111 }, { name: '内胆包', icon: iconC1688_201555613 }, { name: '平板电脑包', icon: iconC1688_127426006 }, { name: '电脑包', icon: iconC1688_1031747 }
  ],
  '儿童休闲箱包': [
    { name: '儿童单肩包', icon: iconC1688_126454007 }, { name: '儿童潮流双肩包', icon: iconC1688_201396201 }, { name: '儿童拉杆箱', icon: iconC1688_127404010 }, { name: '儿童零钱包', icon: iconC1688_127406011 }, { name: '儿童胸包、腰包', icon: iconC1688_201349101 }, { name: '防走失背包', icon: iconC1688_126444002 }
  ],
  '手机包': [
    { name: '手机包', icon: iconC1688_122218002 }
  ],
  '数码包': [
    { name: '摄影包', icon: iconC1688_1036596 }, { name: '数码相机包', icon: iconC1688_127402009 }, { name: '无人机包', icon: iconC1688_201556710 }, { name: '单反相机包', icon: iconC1688_127416009 }
  ],
  '军迷包具': [
    { name: '战术双肩背包', icon: iconC1688_127432007 }, { name: '其他包、包具配件', icon: iconC1688_127420019 }, { name: '腰包、臂包、拎包', icon: iconC1688_127428004 }, { name: '战术腿包', icon: iconC1688_201549108 }, { name: '解放包、单肩包', icon: iconC1688_127422011 }
  ],
  '艺术类箱包': [
    { name: '乐器箱包', icon: iconC1688_1037352 }, { name: '画板包', icon: iconC1688_201562009 }
  ],
  '时尚口红包': [
    { name: '时尚口红包', icon: iconC1688_201558112 }
  ],
  '月子帽、妈咪包': [
    { name: '月子帽、妈咪包', icon: iconC1688_1043801 }
  ],
  '其他袋': [
    { name: '其他袋', icon: iconC1688_1037365 }
  ],
  '背包床、床中床': [
    { name: '背包床、床中床', icon: iconC1688_201304404 }
  ],
  '其他箱': [
    { name: '其他箱', icon: iconC1688_1037344 }
  ],
  '痛包': [
    { name: '双肩痛包', icon: '📦' }
  ],
  '智能骑行箱': [
    { name: '智能骑行箱', icon: '📦' }
  ],
  '其他包': [
    { name: '其他包', icon: iconC1688_1037354 }
  ],
  '纸品湿巾': [
    { name: '抽纸', icon: iconC1688_122398006 }, { name: '湿巾纸', icon: iconC1688_122522005 }, { name: '卫生纸/卷纸', icon: iconC1688_1032777 }, { name: '餐巾纸', icon: iconC1688_122306011 }, { name: '纸尿裤', icon: iconC1688_1042593 }, { name: '面巾纸', icon: iconC1688_1032775 }, { name: '其他生活用纸', icon: iconC1688_1032773 }, { name: '大盘纸', icon: iconC1688_201253202 }, { name: '厨房用纸', icon: iconC1688_122340004 }, { name: '擦手纸', icon: iconC1688_122710001 }, { name: '拉拉裤', icon: iconC1688_124806002 }, { name: '婴儿湿巾', icon: iconC1688_1032774 }, { name: '湿厕纸', icon: iconC1688_201610202 }, { name: '广告纸巾', icon: iconC1688_201455626 }, { name: '手帕纸', icon: iconC1688_122410005 }, { name: '婴儿棉柔巾', icon: iconC1688_201164201 }, { name: '柔巾卷', icon: iconC1688_122314007 }, { name: '保湿纸巾/乳霜纸/云柔巾', icon: iconC1688_201746102 }, { name: '婴儿纸巾', icon: iconC1688_126562004 }, { name: '坐厕纸', icon: iconC1688_122772001 }, { name: '纸尿片', icon: iconC1688_124806001 }, { name: '原轴纸/杠纸', icon: iconC1688_201346006 }, { name: '酒精湿巾', icon: '📦' }, { name: '擦脚纸', icon: iconC1688_202155229 }
  ],
  '口腔清洁护理': [
    { name: '牙刷', icon: iconC1688_10317 }, { name: '牙膏', icon: iconC1688_122216007 }, { name: '其他口腔护理', icon: iconC1688_122264003 }, { name: '牙签、牙线', icon: iconC1688_1036619 }, { name: '口腔护理套装', icon: iconC1688_122702002 }, { name: '漱口水', icon: iconC1688_122220009 }, { name: '舌苔清洁器', icon: iconC1688_201306321 }, { name: '口腔清新剂', icon: iconC1688_122282004 }, { name: '牙贴', icon: iconC1688_201308501 }, { name: '婴儿牙刷/牙膏', icon: iconC1688_126564002 }, { name: '口喷', icon: iconC1688_201309304 }, { name: '牙粉', icon: iconC1688_122192009 }, { name: '假牙清洁', icon: iconC1688_123662003 }, { name: '牙齿美白笔', icon: iconC1688_122706001 }, { name: '旅行（便携）手动牙刷/套装', icon: iconC1688_201335522 }, { name: '月子牙刷', icon: iconC1688_123858005 }, { name: '口腔凝胶', icon: iconC1688_201306002 }, { name: '牙缝刷', icon: '📦' }
  ],
  '美发产品': [
    { name: '洗发水', icon: iconC1688_1047065 }, { name: '染发剂', icon: iconC1688_1034771 }, { name: '摩丝、啫喱水、发蜡、弹力素', icon: iconC1688_1043096 }, { name: '烫染工具', icon: iconC1688_122774001 }, { name: '护发精油', icon: iconC1688_1034776 }, { name: '发膜、倒膜', icon: iconC1688_1047068 }, { name: '头皮护理用品', icon: iconC1688_201338918 }, { name: '其他美发产品', icon: iconC1688_1034768 }, { name: '洗发护发套装', icon: iconC1688_1047070 }, { name: '头发免洗喷雾', icon: iconC1688_201330605 }, { name: '护发素', icon: iconC1688_1047066 }, { name: '育发剂、防脱剂', icon: iconC1688_1034773 }, { name: '烫发剂', icon: iconC1688_1034772 }, { name: '奶疗素、水疗素', icon: iconC1688_122204003 }, { name: '定型喷雾', icon: '📦' }, { name: '碎发整理膏', icon: '📦' }
  ],
  '身体清洁': [
    { name: '身体护理工具', icon: iconC1688_122706002 }, { name: '香皂、皂花', icon: iconC1688_1046967 }, { name: '沐浴液、沐浴露', icon: iconC1688_1046966 }, { name: '身体护理套装', icon: iconC1688_1043503 }, { name: '足浴液、足浴剂', icon: iconC1688_122198008 }, { name: '磨脚石、足部磨砂工具', icon: iconC1688_1043156 }, { name: '洗手液', icon: iconC1688_122282002 }, { name: '泡澡用品/泡澡药包', icon: iconC1688_122276003 }, { name: '止汗香体', icon: iconC1688_1034760 }, { name: '宝宝洗浴护肤品', icon: iconC1688_122962009 }, { name: '浴盐', icon: iconC1688_1036814 }, { name: '其他婴幼儿洗护用品', icon: iconC1688_1043798 }, { name: '足部护理', icon: iconC1688_1046970 }, { name: '搓泥浴宝', icon: iconC1688_122284001 }, { name: '沐浴套装', icon: iconC1688_123650005 }, { name: '泡脚包', icon: '📦' }, { name: '沐浴刷', icon: '📦' }, { name: '宝宝爽身粉/痱子粉', icon: iconC1688_201354741 }, { name: '爽身粉', icon: iconC1688_1034756 }, { name: '止汗走珠', icon: iconC1688_201899901 }, { name: '儿童洗浴护肤礼盒', icon: iconC1688_201350044 }
  ],
  '假发': [
    { name: '假发片', icon: iconC1688_122376005 }, { name: '假发长卷发', icon: iconC1688_122390007 }, { name: 'cos假发', icon: iconC1688_122310011 }, { name: '其他假发', icon: iconC1688_1043508 }, { name: '长直发假发', icon: iconC1688_122374006 }, { name: '假发马尾', icon: iconC1688_122354012 }, { name: '真发假发', icon: iconC1688_122400002 }, { name: '假发短卷发', icon: iconC1688_122348006 }, { name: '假发护理用品', icon: iconC1688_201304626 }, { name: '假发短直发', icon: iconC1688_122372008 }, { name: '假发刘海', icon: iconC1688_122310010 }, { name: '男士假发', icon: iconC1688_122310012 }, { name: '发包/丸子假发', icon: iconC1688_202149247 }
  ],
  '身体护理': [
    { name: '护手霜', icon: iconC1688_1034758 }, { name: '身体乳、霜', icon: iconC1688_1043070 }, { name: '身体贴膏', icon: iconC1688_202060607 }, { name: '其他身体护理用品', icon: iconC1688_122204004 }, { name: '脱毛蜡纸/脱毛膏', icon: iconC1688_1034769 }, { name: '宝宝护臀膏', icon: iconC1688_201357251 }, { name: '手膜', icon: iconC1688_201307309 }, { name: '颈部护理', icon: iconC1688_1046969 }, { name: '护足霜', icon: iconC1688_201307110 }, { name: '身体磨砂、去角质', icon: iconC1688_201302015 }, { name: '足膜', icon: iconC1688_201307111 }, { name: '脱毛刀', icon: iconC1688_201360239 }, { name: '儿童润肤乳', icon: iconC1688_201351666 }, { name: '胸部护理', icon: '📦' }, { name: '纤体膏/霜', icon: iconC1688_1034565 }, { name: '脱毛喷雾/泡沫', icon: iconC1688_201347805 }, { name: '其它足部护理', icon: iconC1688_201307005 }, { name: '美容纤体贴', icon: iconC1688_201329921 }, { name: '手部磨砂、去角质', icon: iconC1688_201308806 }, { name: '足部磨砂、去角质', icon: iconC1688_201310107 }, { name: '纹绣产品', icon: iconC1688_126136006 }
  ],
  '成人/女性护理': [
    { name: '卫生巾', icon: iconC1688_1032776 }, { name: '成人纸尿裤', icon: iconC1688_122604001 }, { name: '成人护理垫', icon: iconC1688_122040002 }, { name: '私处保养', icon: iconC1688_122282001 }, { name: '其他女性护理', icon: iconC1688_201267900 }, { name: '裤型卫生巾', icon: iconC1688_201301403 }, { name: '女用私处洗液', icon: iconC1688_201352146 }, { name: '护垫', icon: iconC1688_122372009 }, { name: '待产包', icon: iconC1688_123936006 }, { name: '产妇卫生巾', icon: iconC1688_123866002 }, { name: '卫生棉条', icon: iconC1688_122350006 }, { name: '孕妈洗护', icon: iconC1688_122980004 }, { name: '液体卫生巾', icon: iconC1688_201354740 }, { name: '私处香氛', icon: iconC1688_201358347 }, { name: '护理垫', icon: iconC1688_123862003 }
  ],
  '衣物清洁护理': [
    { name: '洗衣液', icon: iconC1688_122210007 }, { name: '洗衣粉', icon: iconC1688_122242006 }, { name: '洗衣凝珠', icon: iconC1688_201231605 }, { name: '其他衣物清洁护理', icon: iconC1688_122200010 }, { name: '干洗剂', icon: iconC1688_122202006 }, { name: '洗衣皂', icon: iconC1688_122222006 }, { name: '衣物柔顺剂', icon: iconC1688_122278003 }, { name: '内衣洗衣液', icon: iconC1688_201725606 }, { name: '吸色片/防染色片', icon: iconC1688_201747801 }, { name: '留香珠', icon: iconC1688_201238704 }, { name: '彩漂', icon: iconC1688_122220008 }, { name: '鞋袜除臭剂', icon: iconC1688_201304725 }, { name: '婴幼儿洗衣液/皂', icon: iconC1688_122982008 }, { name: '衣物去渍笔', icon: iconC1688_201312203 }, { name: '洗衣片', icon: iconC1688_201748102 }, { name: '漂白水', icon: iconC1688_122208007 }, { name: '衣领净', icon: iconC1688_122258005 }, { name: '肥皂片洗手片', icon: iconC1688_201774901 }
  ],
  '除臭芳香用品': [
    { name: '香薰', icon: iconC1688_122192008 }, { name: '空气清新/净化剂', icon: iconC1688_122286002 }, { name: '家用除湿剂、干燥剂', icon: iconC1688_122282003 }, { name: '樟脑丸', icon: iconC1688_122276004 }, { name: '除臭剂', icon: iconC1688_122258008 }, { name: '其他空气净化用品', icon: iconC1688_122254006 }, { name: '竹炭包', icon: iconC1688_122248005 }, { name: '甲醛清除剂', icon: iconC1688_122212005 }, { name: '冰箱除味剂', icon: iconC1688_201301126 }, { name: '熏香、盘香、塔香', icon: iconC1688_201633251 }, { name: '无火香薰', icon: iconC1688_201734304 }, { name: '香薰补充液', icon: iconC1688_201774501 }, { name: '香薰石', icon: iconC1688_201747701 }, { name: '香氛喷雾', icon: iconC1688_201734305 }, { name: '香片蜡片', icon: iconC1688_201734104 }, { name: '香薰膏', icon: iconC1688_201771303 }, { name: '除菌卡', icon: iconC1688_201770802 }, { name: '洁烟沙', icon: iconC1688_201733005 }
  ],
  '厨卫清洁剂': [
    { name: '马桶洁厕剂', icon: iconC1688_122258006 }, { name: '多用途清洁剂', icon: iconC1688_122268005 }, { name: '油污清洁剂', icon: iconC1688_122262004 }, { name: '管道疏通剂', icon: iconC1688_122222007 }, { name: '洗洁精', icon: iconC1688_122212004 }, { name: '水垢清洁剂', icon: iconC1688_122278004 }, { name: '洗衣机槽清洁剂', icon: iconC1688_122236003 }, { name: '洗碗洗涤剂', icon: iconC1688_201308319 }, { name: '其他厨卫清洁剂', icon: iconC1688_122272002 }, { name: '洁瓷剂', icon: iconC1688_122218013 }, { name: '卫浴清洁剂', icon: iconC1688_201314003 }, { name: '奶瓶/果蔬清洗', icon: iconC1688_122988008 }, { name: '玻璃清洁剂', icon: iconC1688_122214009 }, { name: '尿池除臭用品', icon: iconC1688_201348201 }, { name: '洗碗粉', icon: iconC1688_201305102 }, { name: '坐便清洁剂', icon: iconC1688_201353148 }, { name: '亮碟（碗）剂', icon: iconC1688_201301915 }, { name: '除霉啫喱', icon: '📦' }, { name: '皂粉清洁球', icon: iconC1688_201747601 }
  ],
  '个护家清加工': [
    { name: '个人护理加工', icon: iconC1688_125066012 }, { name: '日化用品加工', icon: iconC1688_125086010 }, { name: '消毒抑菌用品加工', icon: iconC1688_201303036 }, { name: '女性护理加工', icon: iconC1688_125064009 }, { name: '生活用纸加工', icon: iconC1688_125086009 }, { name: '假发加工', icon: iconC1688_201337117 }
  ],
  '驱虫防蚊灭鼠杀虫用品': [
    { name: '防蚊、防蛀、灭鼠杀虫用品', icon: iconC1688_1043947 }, { name: '清凉油', icon: iconC1688_201346721 }, { name: '驱虫用品', icon: iconC1688_201730511 }, { name: '灭蟑用品', icon: iconC1688_201690302 }, { name: '婴幼儿驱蚊防蚊', icon: iconC1688_122992006 }, { name: '花露水、防蚊液', icon: iconC1688_122260004 }, { name: '驱虫防蚊灭鼠药剂', icon: iconC1688_201774802 }, { name: '蚊香液/蚊香片', icon: iconC1688_201631353 }, { name: '灭蚁用品', icon: iconC1688_201693403 }, { name: '驱蚊手环', icon: iconC1688_201620903 }, { name: '粘鼠板', icon: '📦' }
  ],
  '家居清洁护理': [
    { name: '其他家居清洁护理', icon: iconC1688_122270002 }, { name: '皮革家具护理品', icon: iconC1688_122234006 }, { name: '鞋油', icon: iconC1688_201548101 }, { name: '墙体除霉剂', icon: iconC1688_122280003 }, { name: '布艺用品清洁剂', icon: iconC1688_122262005 }, { name: '空调清洁剂', icon: iconC1688_122258007 }, { name: '家电清洁剂', icon: iconC1688_201730604 }, { name: '墙面清洁剂', icon: iconC1688_201732004 }, { name: '防水喷雾', icon: '📦' }
  ],
  '消毒抑菌用品': [
    { name: '家居消毒液', icon: iconC1688_201303506 }, { name: '消毒抑菌用品套装', icon: iconC1688_201339019 }, { name: '厨卫消毒液', icon: iconC1688_122210008 }, { name: '免洗抑菌凝胶', icon: iconC1688_201332305 }, { name: '抑菌洗手液', icon: iconC1688_201304005 }, { name: '衣物消毒液', icon: iconC1688_201309807 }, { name: '消毒泡腾片', icon: '📦' }, { name: '抑菌皂、粉', icon: iconC1688_201308211 }, { name: '医用酒精', icon: '📦' }, { name: '抑菌洗衣液、洗衣粉', icon: iconC1688_201309509 }, { name: '消毒喷雾', icon: '📦' }, { name: '酒精棉片', icon: '📦' }
  ],
  '地板清洁护理': [
    { name: '地板清洁剂', icon: iconC1688_122248004 }, { name: '地板蜡', icon: iconC1688_122286001 }, { name: '其他地板清洁护理', icon: iconC1688_122240008 }, { name: '地毯干洗剂', icon: iconC1688_122280004 }, { name: '地毯清洁剂', icon: iconC1688_201306421 }
  ],
  '男性护理': [
    { name: '男士私处护理', icon: iconC1688_201355613 }, { name: '男性私处洗液', icon: iconC1688_201351440 }, { name: '男士美发用品', icon: iconC1688_201353913 }, { name: '男士止汗香体', icon: iconC1688_201353613 }, { name: '男士身体清洁', icon: iconC1688_201355216 }, { name: '男士洗发水', icon: iconC1688_201895001 }, { name: '男士洗衣液', icon: iconC1688_201353753 }
  ],
  '美妆工具': [
    { name: '其他美妆工具', icon: iconC1688_1043189 }, { name: '美发梳', icon: iconC1688_1043143 }, { name: '假睫毛', icon: iconC1688_1043174 }, { name: '化妆刷、刷包', icon: iconC1688_1043184 }, { name: '粉扑、美妆蛋', icon: iconC1688_1043179 }, { name: '化妆棉、棉签', icon: iconC1688_1043183 }, { name: '眉刀、眉剪、眉夹', icon: iconC1688_1043177 }, { name: '双眼皮贴、胶水', icon: iconC1688_1043175 }, { name: '卷发球、发卷', icon: iconC1688_1043145 }, { name: '睫毛夹、烫睫毛器', icon: iconC1688_1043176 }, { name: '假睫毛镊子', icon: iconC1688_202021301 }, { name: '面膜纸、棒、碗', icon: iconC1688_1043181 }, { name: '粉刺针、暗疮针、黑头夹', icon: iconC1688_1043178 }, { name: '化妆工具套装', icon: iconC1688_1043188 }, { name: '美睫胶', icon: iconC1688_201310003 }, { name: '洗脸扑', icon: iconC1688_201270664 }, { name: '睫毛刷', icon: iconC1688_201333422 }, { name: '美发剪', icon: iconC1688_1043144 }, { name: '痘痘贴', icon: iconC1688_201836002 }, { name: '卸妆巾、卸妆湿巾', icon: iconC1688_201310903 }, { name: '吸油面纸', icon: iconC1688_1043185 }, { name: '眉刷', icon: iconC1688_201331624 }, { name: '宝宝棉棒/棉签', icon: iconC1688_126578002 }, { name: '粉扑清洁液', icon: iconC1688_201306711 }, { name: '眉卡', icon: iconC1688_201345519 }, { name: '美妆棉柔巾', icon: iconC1688_202169801 }, { name: '画眉、修眉套装', icon: iconC1688_201307407 }, { name: '眉贴', icon: iconC1688_201331227 }, { name: '洗漱手腕带', icon: iconC1688_202150726 }, { name: '细胞夹', icon: '📦' }, { name: '棉签、棉棒、棉包', icon: iconC1688_1048041 }, { name: '嫁接睫毛', icon: '📦' }, { name: '斜嘴夹', icon: iconC1688_202146929 }
  ],
  '美甲产品': [
    { name: '甲片/穿戴甲', icon: iconC1688_1043166 }, { name: '其他美甲产品', icon: iconC1688_1043170 }, { name: '指甲剪、钳、刀', icon: iconC1688_1043163 }, { name: '美甲饰品', icon: iconC1688_1043167 }, { name: '美甲机、光疗灯', icon: iconC1688_1043169 }, { name: '美甲工具套装', icon: iconC1688_1043168 }, { name: '甲油胶', icon: iconC1688_124150002 }, { name: '美甲贴', icon: iconC1688_201301310 }, { name: '指甲锉', icon: iconC1688_1043164 }, { name: '美甲笔', icon: iconC1688_124186007 }, { name: '指甲油、护甲油', icon: iconC1688_1034781 }, { name: '宝宝剪刀/指甲钳', icon: iconC1688_126596001 }, { name: '指甲刷', icon: iconC1688_1043165 }, { name: '卸甲用品', icon: iconC1688_124256002 }, { name: '果冻贴', icon: '📦' }, { name: '指甲养护/精油', icon: iconC1688_202169901 }, { name: '拍拍胶', icon: '📦' }, { name: '穿戴甲胶', icon: '📦' }, { name: '美甲搓条', icon: '📦' }
  ],
  '面部护理': [
    { name: '面霜', icon: iconC1688_1034763 }, { name: '面部护理套装', icon: iconC1688_1036807 }, { name: '洁面产品', icon: iconC1688_1042655 }, { name: '化妆水、爽肤水', icon: iconC1688_1034766 }, { name: '卸妆水/乳/油', icon: iconC1688_1041750 }, { name: '润肤乳液', icon: iconC1688_1034762 }, { name: '防晒霜、防晒喷雾', icon: iconC1688_1034761 }, { name: '手工皂', icon: iconC1688_122708002 }, { name: '鼻贴、鼻膜', icon: iconC1688_1043436 }, { name: '面部磨砂、去角质', icon: iconC1688_1043435 }, { name: '儿童乳液/面霜', icon: iconC1688_201355849 }, { name: '凝胶、软膏', icon: iconC1688_201829522 }, { name: '其他面部护肤品', icon: iconC1688_1034755 }, { name: '面部按摩霜、乳', icon: iconC1688_1043434 }, { name: '黑头导出液', icon: iconC1688_201310409 }, { name: 'T区护理套装', icon: iconC1688_201309108 }, { name: '儿童洗面奶', icon: iconC1688_201360455 }, { name: '宝宝防晒乳/露', icon: iconC1688_201355051 }, { name: '护肤旅行装', icon: iconC1688_201336914 }
  ],
  '面部彩妆': [
    { name: '粉底液/膏', icon: iconC1688_1034785 }, { name: '腮红、胭脂', icon: iconC1688_1034784 }, { name: '隔离/妆前/素颜霜', icon: iconC1688_1046942 }, { name: 'BB霜', icon: iconC1688_1043093 }, { name: '遮瑕', icon: iconC1688_1043095 }, { name: '高光', icon: iconC1688_202017001 }, { name: '粉饼', icon: iconC1688_1040898 }, { name: '修容', icon: iconC1688_201222619 }, { name: '彩妆套装、彩妆盘', icon: iconC1688_1043094 }, { name: '蜜粉、散粉、定妆粉', icon: iconC1688_1040900 }, { name: '定妆喷雾', icon: iconC1688_201775001 }, { name: '其他彩妆', icon: iconC1688_1034778 }, { name: '气垫', icon: iconC1688_202170001 }, { name: '男士彩妆', icon: iconC1688_201304512 }
  ],
  '眼部彩妆': [
    { name: '眼影', icon: iconC1688_1034782 }, { name: '眉笔、眉粉、眉膏', icon: iconC1688_1034779 }, { name: '眼线', icon: iconC1688_1036812 }, { name: '睫毛膏', icon: iconC1688_1034780 }, { name: '卧蚕笔', icon: iconC1688_202154722 }, { name: '儿童彩妆', icon: iconC1688_201916905 }
  ],
  '面膜、面膜粉': [
    { name: '贴片面膜', icon: iconC1688_1034765 }, { name: '涂抹面膜', icon: iconC1688_201305009 }, { name: '面膜粉', icon: iconC1688_201306109 }, { name: '面膜套装', icon: iconC1688_201309107 }, { name: '泥膜', icon: '📦' }, { name: '颈膜', icon: '📦' }
  ],
  '香水': [
    { name: '女士香水', icon: iconC1688_82105 }, { name: '男士香水', icon: iconC1688_201308508 }, { name: '中性香水', icon: iconC1688_201305309 }, { name: '固体香膏', icon: iconC1688_201309513 }, { name: '其他香水', icon: iconC1688_201302810 }, { name: '试香礼盒/工具', icon: iconC1688_202147330 }
  ],
  '唇部彩妆': [
    { name: '口红', icon: iconC1688_1034783 }, { name: '唇釉', icon: iconC1688_201306608 }, { name: '唇笔、唇线笔', icon: iconC1688_1043504 }, { name: '唇彩', icon: iconC1688_201310505 }, { name: '唇蜜', icon: iconC1688_201308311 }
  ],
  '面部精华': [
    { name: '液态精华', icon: iconC1688_1043433 }, { name: '精华油', icon: iconC1688_201840008 }, { name: '安瓶、原液', icon: iconC1688_201307708 }, { name: '次抛精华', icon: iconC1688_202154130 }, { name: '粉状精华', icon: iconC1688_201301111 }
  ],
  '唇部护理': [
    { name: '唇膏、唇油', icon: iconC1688_1043499 }, { name: '唇膜、唇霜', icon: iconC1688_1043500 }, { name: '宝宝护唇/润唇', icon: iconC1688_201358949 }, { name: '唇部精华、啫喱', icon: iconC1688_201306409 }, { name: '唇部护理套装', icon: iconC1688_201304511 }, { name: '唇部磨砂', icon: iconC1688_201309210 }, { name: '其他唇部护理产品', icon: iconC1688_1043502 }
  ],
  '眼部护理': [
    { name: '眼膜', icon: iconC1688_121708002 }, { name: '眼霜', icon: iconC1688_201306811 }, { name: '眼部精华', icon: iconC1688_201308904 }, { name: '眼部护理套装', icon: iconC1688_201309708 }, { name: '眼部护理液/喷雾', icon: '📦' }
  ],
  '精油芳疗': [
    { name: '复方精油', icon: iconC1688_1041576 }, { name: '其它精油芳疗产品', icon: iconC1688_201304311 }, { name: '单方精油', icon: iconC1688_123854001 }, { name: '基底精油', icon: iconC1688_124774001 }, { name: '花水纯露', icon: iconC1688_123666002 }, { name: '精油套装', icon: iconC1688_201924302 }, { name: '手工皂/精油皂', icon: iconC1688_201306907 }
  ],
  '美容仪器': [
    { name: '瘦脸工具', icon: iconC1688_123696002 }, { name: '纹身工具', icon: iconC1688_201302408 }, { name: '美容棒', icon: iconC1688_123702001 }
  ],
  '专业线护肤': [
    { name: '冻干粉', icon: iconC1688_123650004 }, { name: '仪器可导入原液', icon: iconC1688_123646004 }, { name: '院线护理套盒', icon: iconC1688_201302512 }, { name: '美容胶囊', icon: iconC1688_123666003 }, { name: '盐水清洁液（妆字号）', icon: iconC1688_202028601 }, { name: '其他专业线护肤品', icon: iconC1688_201305210 }, { name: '按摩啫喱/乳霜', icon: iconC1688_202017902 }, { name: '盐水清洁液（消字号）', icon: iconC1688_202061506 }, { name: '院线护理凝胶', icon: iconC1688_202025201 }, { name: '院线面膜', icon: iconC1688_202024902 }
  ],
  '男士护肤': [
    { name: '男士面部护理套装', icon: iconC1688_122310013 }, { name: '男士润唇膏', icon: iconC1688_121714001 }, { name: '剃须膏、须后水', icon: iconC1688_1034770 }, { name: '男士洁面', icon: iconC1688_121706001 }, { name: '男士乳液', icon: iconC1688_121710001 }, { name: '男士面部精华', icon: iconC1688_121694002 }, { name: '男士身体护理', icon: iconC1688_122364006 }, { name: '男士爽肤水', icon: iconC1688_121708001 }, { name: '男士面膜', icon: iconC1688_121710002 }, { name: '男士眼霜', icon: iconC1688_121712001 }
  ],
  '美妆日化加工': [
    { name: '面部护理加工定制', icon: iconC1688_1044067 }, { name: '身体护理加工定制', icon: iconC1688_201305507 }, { name: '美妆工具加工定制', icon: iconC1688_125062022 }, { name: '面膜加工定制', icon: iconC1688_125070014 }, { name: '眼部护理加工定制', icon: iconC1688_201310022 }, { name: '彩妆加工定制', icon: iconC1688_201306522 }, { name: '香水加工定制', icon: iconC1688_201304821 }, { name: '面部精华加工定制', icon: iconC1688_201309831 }, { name: '唇部护理加工定制', icon: iconC1688_201309512 }, { name: '专业线护肤加工定制', icon: iconC1688_124824007 }, { name: '精油芳疗加工定制', icon: iconC1688_201301632 }, { name: '美甲产品加工定制', icon: iconC1688_201309020 }
  ],
  '外用液体敷料（医疗器械）': [
    { name: '敷料贴', icon: iconC1688_201964701 }, { name: '液体类敷料', icon: iconC1688_201955803 }, { name: '盐水液体敷料（械字号）', icon: iconC1688_202025403 }, { name: '水胶体类敷料', icon: iconC1688_201962902 }, { name: '外用敷料组合装', icon: iconC1688_201964601 }, { name: '皮肤创面喷雾&气雾剂', icon: iconC1688_202025801 }
  ],
  '纹绣用品': [
    { name: '其他纹绣用品', icon: iconC1688_202029101 }, { name: '纹绣辅材', icon: iconC1688_202029401 }, { name: '纹绣色料', icon: iconC1688_202030901 }, { name: '纹绣辅助剂', icon: iconC1688_202030701 }, { name: '纹绣用品套装', icon: iconC1688_202028402 }, { name: '纹绣手工笔', icon: iconC1688_202028901 }
  ],
  '美容代理加盟': [
    { name: '美容代理加盟', icon: iconC1688_1042950 }
  ],
  '身体彩绘': [
    { name: '身体彩妆', icon: iconC1688_202147645 }
  ],
  '益智、科教玩具': [
    { name: '积木类', icon: iconC1688_181303 }, { name: '其他益智玩具', icon: iconC1688_1033658 }, { name: '拼图、拼板', icon: iconC1688_1033661 }, { name: '拼插类玩具', icon: iconC1688_122982010 }, { name: '智力魔方', icon: iconC1688_1033660 }, { name: '科教玩具', icon: iconC1688_123648004 }, { name: '彩泥/粘土/沙', icon: iconC1688_122992009 }, { name: '儿童乐器', icon: iconC1688_122982011 }, { name: '磁力片/磁力球/磁力积木', icon: iconC1688_201332716 }, { name: '学习机/早教机/早教智能', icon: iconC1688_122988010 }, { name: '感统训练器材/设备', icon: iconC1688_201371903 }, { name: '儿童画板', icon: iconC1688_123752006 }, { name: '建筑/DIY小屋/拼装玩具', icon: iconC1688_201375701 }, { name: '科学实验玩具', icon: iconC1688_201359402 }, { name: '卡片、卡牌、闪卡玩具', icon: iconC1688_201878001 }, { name: '陶瓷彩绘/沙画/水彩', icon: iconC1688_122986008 }, { name: '儿童早教教具/套装', icon: iconC1688_201358702 }, { name: '串珠、绕珠', icon: iconC1688_122984010 }, { name: '玩具挂图/认知卡', icon: iconC1688_201351403 }, { name: '解环、解锁', icon: iconC1688_1033664 }, { name: '儿童思维训练教具', icon: iconC1688_201330613 }, { name: '钓鱼类玩具', icon: iconC1688_201376001 }, { name: '早教闪卡/潜能开发卡', icon: iconC1688_201357202 }, { name: '软陶泥', icon: iconC1688_124736030 }, { name: '考古挖掘玩具', icon: iconC1688_201563815 }, { name: '叠叠圈/叠套玩具', icon: iconC1688_201376101 }, { name: '智力解题/通关玩具', icon: iconC1688_201376201 }, { name: '智力迷宫', icon: iconC1688_1033662 }, { name: '其他形状认知/配对玩具', icon: iconC1688_201374502 }, { name: '螺母拆装/组合玩具', icon: iconC1688_201375901 }, { name: 'STEAM玩具', icon: '📦' }, { name: '彩虹圈', icon: iconC1688_122984011 }, { name: '有声挂图', icon: iconC1688_122990006 }, { name: '儿童多功能玩具台/游戏台', icon: iconC1688_201352804 }, { name: '珠算架', icon: iconC1688_122984012 }, { name: '插珠/蘑菇插钉', icon: iconC1688_201375801 }, { name: '切切乐', icon: iconC1688_201376002 }, { name: '万花筒', icon: iconC1688_122992008 }, { name: '几何形状套柱', icon: iconC1688_201374902 }, { name: '婴幼儿学爬玩具', icon: iconC1688_201351704 }, { name: '数字屋/形状盒/多孔认知玩具', icon: iconC1688_201371402 }, { name: '教学时钟', icon: iconC1688_122988011 }, { name: '故事机', icon: iconC1688_201352406 }, { name: '早教书籍', icon: iconC1688_122986007 }
  ],
  '公仔、玩偶、娃娃': [
    { name: '毛绒公仔、玩偶、娃娃', icon: iconC1688_122986002 }, { name: '搪胶/塑胶公仔、玩偶、娃娃', icon: iconC1688_122992005 }, { name: '娃娃配饰', icon: iconC1688_122982003 }, { name: '娃衣', icon: iconC1688_202172501 }, { name: '其他公仔、玩偶、娃娃', icon: iconC1688_181305 }, { name: '玩偶', icon: iconC1688_122962005 }, { name: '布类公仔、玩偶、娃娃', icon: iconC1688_122988003 }, { name: '棉花娃娃', icon: iconC1688_201517702 }, { name: '蛋糕装饰配件', icon: iconC1688_201333110 }, { name: '木偶', icon: iconC1688_1037283 }, { name: 'BJD娃娃', icon: '📦' }, { name: '石膏娃娃', icon: '📦' }
  ],
  '新奇特玩具': [
    { name: '减压玩具', icon: iconC1688_201340411 }, { name: '盲盒玩具/盲袋玩具/洞洞乐', icon: iconC1688_201372301 }, { name: '捏捏乐', icon: '📦' }, { name: '慢回弹玩具', icon: iconC1688_201331613 }, { name: '其它新奇玩具', icon: iconC1688_181325 }, { name: '整人玩具', icon: iconC1688_122982005 }, { name: '其他创意玩具', icon: iconC1688_201161804 }, { name: '扭蛋', icon: iconC1688_201519901 }, { name: '拼豆/拼豆配件', icon: '📦' }, { name: '魔术玩具', icon: iconC1688_1031849 }, { name: '感应玩具', icon: iconC1688_1048135 }, { name: '搞笑玩具', icon: iconC1688_122984006 }, { name: '扭扭棒', icon: '📦' }, { name: '太阳能玩具', icon: iconC1688_122962008 }, { name: 'AI智能玩具', icon: '📦' }, { name: '巴克球', icon: iconC1688_201160305 }, { name: '摇摇乐', icon: '📦' }, { name: '玩具磁力棒', icon: iconC1688_201161109 }, { name: '糖玩', icon: '📦' }
  ],
  '运动、休闲、传统玩具': [
    { name: '棋牌、桌游玩具', icon: iconC1688_124744034 }, { name: '球类', icon: iconC1688_1045521 }, { name: '戏水玩具', icon: iconC1688_123648007 }, { name: '其他运动/休闲玩具', icon: iconC1688_201340412 }, { name: '陀螺', icon: iconC1688_1045532 }, { name: '泡泡玩具', icon: iconC1688_123648006 }, { name: '储蓄罐', icon: iconC1688_201228317 }, { name: '音乐盒', icon: iconC1688_201307405 }, { name: '儿童游戏围栏', icon: iconC1688_201376501 }, { name: '飞碟、飞盘、竹蜻蜓', icon: iconC1688_1045530 }, { name: '游艺设备', icon: iconC1688_124734035 }, { name: '跳跃类玩具', icon: iconC1688_123646003 }, { name: '沙包/呼啦圈/投掷套圈', icon: iconC1688_123650002 }, { name: '滑行玩具', icon: iconC1688_124740032 }, { name: '风筝', icon: iconC1688_1032031 }, { name: '跳跳马/跳跳球', icon: iconC1688_1045529 }, { name: '传统怀旧类玩具', icon: iconC1688_1045531 }, { name: '悠悠(溜溜)球', icon: iconC1688_201350501 }, { name: '风车', icon: iconC1688_201330313 }, { name: '婴儿游泳池', icon: iconC1688_123864001 }, { name: '海洋球', icon: iconC1688_201376401 }, { name: '手掌拍/拍手器', icon: iconC1688_201161110 }
  ],
  '电动/遥控玩具': [
    { name: '遥控车', icon: iconC1688_122962002 }, { name: '玩具枪', icon: iconC1688_122980002 }, { name: '惯性/回力玩具', icon: iconC1688_123662002 }, { name: '遥控飞机', icon: iconC1688_122962003 }, { name: '其它电动玩具', icon: iconC1688_122992003 }, { name: '电动轨道车', icon: iconC1688_122990001 }, { name: '电子宠物', icon: iconC1688_122992002 }, { name: '电动公仔', icon: iconC1688_122984002 }, { name: '玩具电动车', icon: iconC1688_122984001 }, { name: '发条玩具', icon: iconC1688_122988009 }, { name: '飞行器玩具', icon: iconC1688_201372303 }, { name: '电动/遥控机器人', icon: iconC1688_201350601 }, { name: '遥控船', icon: iconC1688_122982001 }, { name: '遥控坦克', icon: iconC1688_122980001 }, { name: '玩具无人机', icon: '📦' }
  ],
  '模型玩具': [
    { name: '手办模型', icon: iconC1688_122984003 }, { name: '车模型', icon: iconC1688_1033668 }, { name: '其他模型玩具', icon: iconC1688_1033666 }, { name: '航空模型', icon: iconC1688_1033670 }, { name: '机器人模型', icon: iconC1688_1045669 }, { name: '动物/植物仿真模型', icon: iconC1688_122990002 }, { name: '建筑模型', icon: iconC1688_1045648 }, { name: '军事模型', icon: iconC1688_1033667 }, { name: '其它仿真模型玩具', icon: iconC1688_201375601 }, { name: '仿真食物工艺品', icon: iconC1688_201352037 }, { name: '恐龙玩具', icon: iconC1688_201375301 }, { name: '仿真果蔬/食物玩具', icon: iconC1688_201375501 }, { name: '仿真动物工艺品', icon: iconC1688_201357140 }, { name: '仿真刀剑', icon: iconC1688_201351742 }, { name: '航海模型', icon: iconC1688_1033669 }, { name: '萌粒', icon: iconC1688_201375401 }, { name: '仿真人物工艺品', icon: iconC1688_201351650 }
  ],
  '童车、背带': [
    { name: '背巾/背婴带/腰凳', icon: iconC1688_124740031 }, { name: '童车/座椅配件', icon: iconC1688_124256005 }, { name: '婴儿推车', icon: iconC1688_10286 }, { name: '儿童电动车', icon: iconC1688_122982002 }, { name: '扭扭车', icon: iconC1688_122984004 }, { name: '儿童滑板车', icon: iconC1688_122986004 }, { name: '学步车', icon: iconC1688_122986001 }, { name: '儿童平衡车', icon: iconC1688_201584201 }, { name: '儿童三轮车', icon: iconC1688_122986003 }, { name: '童自行车', icon: iconC1688_122992004 }, { name: '学步带', icon: iconC1688_201306303 }, { name: '单杆轻便式推车', icon: iconC1688_201163109 }, { name: '防走失用品', icon: iconC1688_201310102 }, { name: '儿童独轮车', icon: iconC1688_201591202 }
  ],
  '过家家玩具': [
    { name: '其他过家家玩具', icon: iconC1688_181311 }, { name: '餐厨具玩具', icon: iconC1688_122984008 }, { name: '饰品玩具', icon: iconC1688_122986006 }, { name: '医具玩具', icon: iconC1688_122982009 }, { name: '家具玩具', icon: iconC1688_122984009 }, { name: '工具玩具', icon: iconC1688_122988006 }, { name: '城堡别墅玩具', icon: iconC1688_122992007 }, { name: '彩妆玩具', icon: iconC1688_123648005 }, { name: '小家电玩具', icon: iconC1688_201158809 }
  ],
  '婴儿玩具': [
    { name: '室内攀爬/游戏屋/球池', icon: iconC1688_122988013 }, { name: '摇铃床铃', icon: iconC1688_122990007 }, { name: '爬行垫/游戏垫', icon: iconC1688_122988012 }, { name: '其他婴幼儿教具', icon: iconC1688_1033663 }, { name: '宝宝布书', icon: iconC1688_122980006 }, { name: '婴儿健身架', icon: iconC1688_122992012 }, { name: '车挂/床挂玩具', icon: iconC1688_122980007 }, { name: '其他婴儿玩具', icon: iconC1688_126994076 }, { name: '玩具学步车', icon: iconC1688_122962013 }, { name: '浴室玩具', icon: iconC1688_201336406 }, { name: '婴儿手抓球', icon: iconC1688_201345603 }, { name: '安抚玩具', icon: iconC1688_201333114 }, { name: '安抚摇椅体/摇摇车', icon: iconC1688_122984015 }, { name: '鼓类玩具', icon: iconC1688_122992011 }, { name: '婴儿胎发牙齿收纳屋', icon: iconC1688_122980008 }, { name: '儿童帐篷', icon: iconC1688_202174504 }, { name: '布质/软胶积木', icon: iconC1688_201331817 }, { name: '木马/摇马', icon: iconC1688_201338605 }, { name: '沙锤/拨浪鼓', icon: iconC1688_201334105 }, { name: '敲击玩具', icon: iconC1688_201345402 }, { name: '婴儿健身玩具', icon: iconC1688_201336405 }, { name: '不倒翁', icon: iconC1688_201332004 }, { name: '推拉玩具', icon: iconC1688_201345903 }
  ],
  '电子/发光玩具': [
    { name: '发光玩具', icon: iconC1688_122992001 }, { name: '电子玩具', icon: iconC1688_124022003 }, { name: '发光棒', icon: iconC1688_201155706 }, { name: '发光手环', icon: iconC1688_201162208 }
  ],
  '毛绒/布艺公仔玩具': [
    { name: '公仔挂件', icon: iconC1688_201162807 }, { name: '公仔抱枕', icon: iconC1688_201161203 }, { name: '抓娃娃机公仔', icon: iconC1688_201162206 }, { name: '毛绒公仔椅', icon: iconC1688_201162602 }, { name: '仿真公仔', icon: iconC1688_201161202 }, { name: '吉祥物公仔', icon: iconC1688_201161107 }, { name: 'ins公仔', icon: iconC1688_201157304 }, { name: '布老虎', icon: iconC1688_1032026 }
  ],
  '玩具配件': [
    { name: '玩具配件', icon: iconC1688_1043076 }
  ],
  '充气玩具': [
    { name: '其他充气玩具', icon: iconC1688_1048136 }, { name: '卡通气模玩具', icon: iconC1688_122962010 }, { name: '大型充气玩具', icon: iconC1688_122990004 }
  ],
  '积木拼插类玩具': [
    { name: '中颗粒积木', icon: iconC1688_201162306 }, { name: '大颗粒积木', icon: iconC1688_201157905 }, { name: '多米诺骨牌', icon: iconC1688_201159106 }, { name: '积木花', icon: '📦' }, { name: '雪花片', icon: iconC1688_201162405 }, { name: '电子积木', icon: iconC1688_201160505 }
  ],
  '娃娃及娃娃配件': [
    { name: '娃娃玩具配件', icon: iconC1688_201157706 }, { name: '娃娃家具', icon: iconC1688_201159104 }, { name: '娃娃屋', icon: iconC1688_201157607 }, { name: '娃娃公仔', icon: iconC1688_201155904 }, { name: '娃娃车', icon: iconC1688_201159804 }
  ],
  '儿童音乐玩具': [
    { name: '儿童电子琴', icon: iconC1688_201687704 }, { name: '口风琴/笛子/吹奏乐器玩具', icon: iconC1688_201692102 }, { name: '敲琴', icon: iconC1688_201375302 }, { name: '手拍鼓', icon: iconC1688_201692904 }, { name: '架子鼓/小军鼓/打击乐器玩具', icon: iconC1688_201691003 }
  ],
  '其他类玩具': [
    { name: '其他类玩具', icon: iconC1688_1045593 }
  ],
  '玩具加工定制': [
    { name: '玩具加工定制', icon: iconC1688_126482002 }
  ],
  '库存玩具': [
    { name: '库存玩具', icon: iconC1688_181312 }
  ],
  '玩具项目合作': [
    { name: '玩具项目合作', icon: iconC1688_1031836 }
  ],
  '正版动漫形象': [
    { name: '正版动漫形象', icon: iconC1688_124736019 }
  ],
  '猫狗用品': [
    { name: '狗狗窝/笼/垫', icon: iconC1688_121840001 }, { name: '猫猫窝/笼/垫', icon: iconC1688_121846002 }, { name: '猫猫玩具', icon: iconC1688_121784004 }, { name: '狗狗玩具', icon: iconC1688_121836002 }, { name: '狗狗牵引', icon: iconC1688_121802003 }, { name: '猫猫食具', icon: iconC1688_121778004 }, { name: '狗狗食具', icon: iconC1688_121784003 }, { name: '猫砂', icon: iconC1688_122584001 }, { name: '猫猫包、箱', icon: iconC1688_121810003 }, { name: '猫抓板', icon: iconC1688_201898101 }, { name: '猫爬架', icon: iconC1688_201897301 }, { name: '狗狗包、箱', icon: iconC1688_121842001 }, { name: '宠物推车', icon: iconC1688_201309806 }, { name: '止吠器', icon: iconC1688_201304507 }, { name: '嘴套', icon: iconC1688_201220511 }, { name: '猫猫牵引', icon: iconC1688_121780003 }, { name: '储粮桶', icon: iconC1688_201229809 }, { name: '猫别墅', icon: '📦' }
  ],
  '宠物服饰、配饰': [
    { name: '狗狗服装', icon: iconC1688_121778003 }, { name: '宠物项圈', icon: iconC1688_201309909 }, { name: '宠物鞋靴', icon: iconC1688_122586001 }, { name: '宠物帽子', icon: iconC1688_201309405 }, { name: '宠物围巾', icon: iconC1688_201304209 }, { name: '猫猫服饰', icon: iconC1688_121810004 }, { name: '宠物挂牌/挂饰', icon: iconC1688_201306406 }, { name: '宠物绝育服/生理裤', icon: iconC1688_201625901 }, { name: '宠物头饰', icon: iconC1688_201302008 }, { name: '伊丽莎白圈', icon: iconC1688_201304306 }, { name: '宠物袜子', icon: iconC1688_201304806 }, { name: '宠物自背包', icon: iconC1688_201301109 }
  ],
  '猫/狗美容清洁用品': [
    { name: '狗狗清洁美容工具', icon: iconC1688_122110003 }, { name: '猫厕所/猫砂盆', icon: iconC1688_200520003 }, { name: '宠物尿片/尿垫/护垫', icon: iconC1688_200534001 }, { name: '宠物梳子', icon: iconC1688_201863104 }, { name: '宠物拾便袋', icon: iconC1688_201305504 }, { name: '除毛用品', icon: iconC1688_201304911 }, { name: '宠物电推剪', icon: iconC1688_201863702 }, { name: '猫猫清洁美容工具', icon: iconC1688_122112001 }, { name: '狗厕所', icon: iconC1688_201217710 }, { name: '宠物指甲剪', icon: iconC1688_201868702 }, { name: '猫砂铲', icon: iconC1688_201220215 }, { name: '口腔清洁', icon: iconC1688_201307107 }, { name: '狗狗香波浴液', icon: iconC1688_121838001 }, { name: '空气清新', icon: iconC1688_121776005 }, { name: '宠物饮水机', icon: iconC1688_201302508 }, { name: '美容台', icon: iconC1688_201309705 }, { name: '拾便器', icon: iconC1688_121832004 }, { name: '耳部清洁', icon: iconC1688_201305908 }, { name: '眼部清洁', icon: iconC1688_201308609 }, { name: '宠物浴池/浴盆', icon: iconC1688_201227806 }, { name: '宠物烘干箱', icon: iconC1688_201308610 }, { name: '脚掌滋润/护理', icon: iconC1688_201309004 }, { name: '猫猫香波浴液', icon: iconC1688_121848001 }, { name: '禁区喷剂', icon: iconC1688_121830003 }, { name: '排便定位', icon: iconC1688_121802005 }, { name: '宠物美容服', icon: iconC1688_201301507 }
  ],
  '园林资材': [
    { name: '园艺工具', icon: iconC1688_124066001 }, { name: '其他园林资材', icon: iconC1688_1033755 }, { name: '园艺灌溉工具', icon: iconC1688_124742032 }, { name: '栽培基质', icon: iconC1688_1033758 }, { name: '篱笆/栅栏', icon: iconC1688_201330213 }, { name: '营养液', icon: iconC1688_124744038 }
  ],
  '水族世界': [
    { name: '其它水族用品', icon: iconC1688_121846004 }, { name: '水族过滤设备', icon: iconC1688_122534002 }, { name: '造景/装饰', icon: iconC1688_125270018 }, { name: '潜水泵', icon: iconC1688_125270020 }, { name: '水族增氧泵', icon: iconC1688_122592001 }, { name: '鱼缸', icon: iconC1688_122532002 }, { name: '鱼缸清洁用具', icon: iconC1688_121814005 }, { name: '温控设备', icon: iconC1688_125274011 }, { name: '水族照明设备', icon: iconC1688_125274010 }, { name: '观赏鱼饲料', icon: iconC1688_121772002 }, { name: '喂食器', icon: iconC1688_121830002 }, { name: '造景石', icon: iconC1688_121846003 }, { name: '水草及肥料', icon: iconC1688_121862002 }, { name: '观赏鱼', icon: iconC1688_121800002 }, { name: '鱼捞及配件', icon: iconC1688_125494001 }, { name: '观赏龟、鳖', icon: iconC1688_121774006 }, { name: '水族箱', icon: iconC1688_121862003 }, { name: '孵化器', icon: iconC1688_125270019 }, { name: '杀毒灭菌设备', icon: iconC1688_125276005 }, { name: '水温计', icon: iconC1688_125272008 }, { name: '其他水族宠物饲料', icon: iconC1688_121862001 }, { name: '其它水族宠物', icon: iconC1688_121850004 }, { name: '水族PH计', icon: iconC1688_125264017 }, { name: '定时器/自控系统', icon: iconC1688_125274012 }, { name: '宠物蟹、观赏蟹', icon: iconC1688_121860002 }, { name: '宠物虾、观赏虾', icon: iconC1688_121786004 }, { name: '宠物螺、观赏螺', icon: iconC1688_121850003 }, { name: '底沙', icon: '📦' }
  ],
  '花盆、花瓶': [
    { name: '花盆容器', icon: iconC1688_1033759 }, { name: '装饰花瓶', icon: iconC1688_201229009 }, { name: '花盆装饰', icon: iconC1688_124270001 }, { name: '微景观', icon: iconC1688_201230513 }, { name: '水培植物瓶、生态瓶', icon: iconC1688_122332004 }, { name: '微景观瓶', icon: iconC1688_124268001 }
  ],
  '小宠及用品': [
    { name: '其他小宠用品', icon: iconC1688_121814004 }, { name: '鸟笼', icon: iconC1688_121810005 }, { name: '仓鼠窝、笼', icon: iconC1688_121776004 }, { name: '鸟食', icon: iconC1688_121854002 }, { name: '鸟类', icon: iconC1688_121854001 }, { name: '仓鼠生活用品', icon: iconC1688_121864001 }, { name: '仓鼠玩具', icon: iconC1688_121860001 }, { name: '兔子窝、笼', icon: iconC1688_121856001 }, { name: '兔子主粮', icon: iconC1688_121774005 }, { name: '仓鼠主粮', icon: iconC1688_121814003 }, { name: '仓鼠零食', icon: iconC1688_121844002 }, { name: '其他小宠', icon: iconC1688_121774004 }, { name: '仓鼠清洁用品', icon: iconC1688_121850002 }, { name: '龙猫窝、笼', icon: iconC1688_121828002 }, { name: '龙猫生活用品', icon: iconC1688_121862004 }, { name: '兔子', icon: iconC1688_121852001 }, { name: '龙猫零食', icon: iconC1688_121836004 }, { name: '仓鼠', icon: iconC1688_121784005 }, { name: '龙猫主粮', icon: iconC1688_121778006 }, { name: '龙猫清洁用品', icon: iconC1688_121778007 }, { name: '鹦鹉玩具', icon: '📦' }, { name: '龙猫', icon: iconC1688_121782004 }
  ],
  '猫/狗主粮': [
    { name: '猫猫干粮', icon: iconC1688_121824002 }, { name: '狗狗干粮', icon: iconC1688_121780002 }, { name: '猫猫主食罐头', icon: iconC1688_201872901 }, { name: '猫猫湿粮', icon: iconC1688_121846001 }, { name: '狗狗湿粮', icon: iconC1688_121832001 }
  ],
  '其他宠物用品': [
    { name: '其他宠物周边用品', icon: iconC1688_121852002 }, { name: '宠物门栏', icon: iconC1688_124744030 }, { name: '训练用品', icon: iconC1688_123290004 }, { name: '宠物殡葬用品', icon: iconC1688_201304913 }, { name: '宠物医疗用品', icon: iconC1688_201159805 }, { name: '宠物定位器', icon: iconC1688_124264003 }
  ],
  '猫/狗零食': [
    { name: '猫猫零食', icon: iconC1688_121832002 }, { name: '狗狗罐头、零食', icon: iconC1688_121812002 }, { name: '猫猫零食罐头', icon: iconC1688_201859504 }, { name: '狗咬胶/磨牙棒', icon: iconC1688_201859003 }, { name: '宠物冻干', icon: '📦' }, { name: '宠物饮品', icon: iconC1688_201353806 }
  ],
  '宠物保健品': [
    { name: '狗狗保健品', icon: iconC1688_121834001 }, { name: '猫猫保健品', icon: iconC1688_121804002 }, { name: '营养膏', icon: iconC1688_200544002 }, { name: '化毛膏/化毛片', icon: '📦' }, { name: '强化免疫', icon: iconC1688_201864207 }, { name: '宠物奶粉', icon: iconC1688_200518003 }, { name: '兽用益生菌', icon: iconC1688_200544001 }, { name: '健骨补钙', icon: iconC1688_201863904 }, { name: '兽用卵磷脂', icon: iconC1688_200542001 }, { name: '兔子保健品', icon: iconC1688_201156105 }
  ],
  '宠物智能设备': [
    { name: '宠物智能喂养设备', icon: iconC1688_201217818 }, { name: '智能猫厕所', icon: iconC1688_201872801 }, { name: '宠物智能除味器/空气净化', icon: iconC1688_201864105 }, { name: '宠物智能穿戴设备', icon: iconC1688_123736008 }
  ],
  '林业及园林业副产品': [
    { name: '干花', icon: iconC1688_1046648 }, { name: '竹木、藤苇、干草', icon: iconC1688_117 }, { name: '其他林业副产品', icon: iconC1688_1046647 }, { name: '木炭', icon: iconC1688_122 }
  ],
  '宠物医药': [
    { name: '狗狗医疗药用', icon: iconC1688_121836001 }, { name: '宠物检测试纸/设备', icon: iconC1688_200524002 }, { name: '驱虫药物', icon: iconC1688_200532002 }, { name: '猫猫医疗药用', icon: iconC1688_121782003 }, { name: '宠物体温计', icon: iconC1688_200540001 }, { name: '皮肤治疗', icon: iconC1688_200518002 }, { name: '消毒杀菌', icon: iconC1688_121786005 }, { name: '兔子药品', icon: iconC1688_121804004 }
  ],
  '盆栽、盆景': [
    { name: '盆栽', icon: iconC1688_124190012 }, { name: '观赏凤梨', icon: iconC1688_1045490 }, { name: '盆景', icon: iconC1688_1045487 }, { name: '兰科植物', icon: iconC1688_1045491 }
  ],
  '园林植物': [
    { name: '其他园林植物', icon: iconC1688_1033741 }, { name: '仙人掌及多肉植物', icon: iconC1688_1045488 }, { name: '灌木', icon: iconC1688_1033748 }, { name: '乔木', icon: iconC1688_1033749 }, { name: '园林果树', icon: iconC1688_126018001 }, { name: '草坪', icon: iconC1688_1033743 }, { name: '水生植物', icon: iconC1688_1045514 }, { name: '竹类植物', icon: iconC1688_1033747 }, { name: '蕨类植物', icon: iconC1688_1045489 }, { name: '藤本植物', icon: iconC1688_1033745 }
  ],
  '种子、种苗及种球': [
    { name: '种子', icon: iconC1688_125504001 }, { name: '种球', icon: iconC1688_125502001 }, { name: '草种子', icon: '📦' }, { name: '种苗', icon: iconC1688_125500001 }, { name: '树苗', icon: iconC1688_10016 }
  ],
  '花卉': [
    { name: '鲜切花', icon: iconC1688_1046605 }, { name: '宿根花卉', icon: iconC1688_1045493 }, { name: '一、二年生花卉', icon: iconC1688_1033701 }, { name: '月季蔷薇类植物', icon: iconC1688_1045515 }, { name: '球根花卉', icon: iconC1688_1045497 }
  ],
  '宠物活体': [
    { name: '猫', icon: iconC1688_121844001 }, { name: '狗', icon: iconC1688_121830001 }
  ],
  '灯具灯饰': [
    { name: 'LED装饰灯', icon: iconC1688_1046768 }, { name: '吊灯', icon: iconC1688_1032771 }, { name: '吸顶灯', icon: iconC1688_1032768 }, { name: '室内壁灯', icon: iconC1688_1032770 }, { name: '风扇灯', icon: iconC1688_122794008 }, { name: '落地灯', icon: iconC1688_1032769 }, { name: '其他室内灯具', icon: iconC1688_1032766 }, { name: '镜前灯', icon: iconC1688_1037949 }, { name: '成套灯具', icon: iconC1688_201308616 }, { name: '卤素灯/石英灯', icon: iconC1688_123858002 }, { name: '荧光灯', icon: iconC1688_123858003 }, { name: 'LED厨卫灯', icon: iconC1688_123620001 }
  ],
  '台灯夜灯': [
    { name: '小夜灯', icon: iconC1688_1035217 }, { name: '氛围投影灯', icon: iconC1688_201770902 }, { name: '装饰台灯', icon: iconC1688_122798003 }, { name: '阅读台灯（学习、护眼）', icon: iconC1688_122744005 }, { name: '创意夜灯', icon: iconC1688_127876014 }, { name: 'USB灯', icon: iconC1688_1045065 }, { name: '创意台灯', icon: iconC1688_127890015 }, { name: '智能夜灯', icon: iconC1688_127902014 }, { name: '屏幕护眼灯', icon: iconC1688_201348401 }, { name: '普通照明台灯', icon: iconC1688_1032772 }, { name: '酷毙灯', icon: iconC1688_201334221 }, { name: '充电夜灯', icon: iconC1688_127872009 }, { name: '充电台灯', icon: iconC1688_127870013 }, { name: '拾音灯', icon: iconC1688_201772202 }, { name: '智能台灯', icon: iconC1688_127926012 }
  ],
  '室外照明灯具': [
    { name: '太阳能灯', icon: iconC1688_1032271 }, { name: '投光灯', icon: iconC1688_1046771 }, { name: '庭院灯', icon: iconC1688_1032293 }, { name: '草坪灯', icon: iconC1688_1034971 }, { name: '景观灯', icon: iconC1688_1032292 }, { name: '室外壁灯', icon: iconC1688_121188012 }, { name: '水底灯', icon: iconC1688_121192020 }, { name: '路灯', icon: iconC1688_1046772 }, { name: '其他室外照明灯具', icon: iconC1688_1032287 }, { name: '投射灯/聚光灯', icon: iconC1688_1034973 }, { name: '洗墙灯', icon: iconC1688_1046793 }, { name: '道路照明灯', icon: iconC1688_10221 }, { name: 'LED数码管', icon: iconC1688_122272001 }, { name: '埋地灯', icon: iconC1688_1034970 }, { name: '探照灯', icon: iconC1688_1034972 }, { name: '地脚灯/墙脚灯/台阶灯', icon: iconC1688_121192021 }, { name: '线条灯/灯条', icon: iconC1688_126512002 }, { name: '室外夜灯', icon: iconC1688_201867202 }, { name: '户外灯带', icon: iconC1688_126508003 }, { name: '高杆灯', icon: iconC1688_1034969 }, { name: '泛光灯', icon: iconC1688_1034974 }, { name: '隧道灯具', icon: iconC1688_1034975 }, { name: '点光源/像素灯', icon: iconC1688_126480002 }, { name: '地砖灯', icon: iconC1688_121188013 }, { name: '瓦楞灯/瓦片灯', icon: iconC1688_126476004 }, { name: 'LED护栏管/轮廓灯', icon: iconC1688_1046770 }, { name: '码头/桥梁灯具', icon: iconC1688_1032291 }
  ],
  '照明电筒': [
    { name: '手电筒、手握式电筒', icon: iconC1688_124190017 }, { name: '头灯、头戴式电筒', icon: iconC1688_124262008 }, { name: '手电筒', icon: iconC1688_126562002 }, { name: '提灯、手提式电筒', icon: iconC1688_124274002 }, { name: '其他照明电筒', icon: iconC1688_124270006 }, { name: '骑行灯、夜骑灯、固定电筒', icon: iconC1688_124272006 }, { name: 'LED移动工作灯', icon: iconC1688_123616018 }, { name: '照明电筒配件', icon: iconC1688_124274003 }, { name: '钓鱼灯、落地式电筒', icon: iconC1688_124268006 }, { name: '架灯、支架式电筒', icon: iconC1688_124264006 }, { name: '手腕灯、手戴式电筒', icon: iconC1688_124280001 }, { name: 'LED防爆手电筒', icon: iconC1688_124188004 }, { name: '电棍棒、防身电筒', icon: iconC1688_124190018 }
  ],
  'LED灯串': [
    { name: '室内LED灯串', icon: iconC1688_121192024 }, { name: '室外LED灯串', icon: iconC1688_1032267 }
  ],
  '无主灯照明': [
    { name: 'LED灯带', icon: iconC1688_1046769 }, { name: '射灯', icon: iconC1688_123854003 }, { name: '筒灯', icon: iconC1688_1032767 }, { name: 'LED硬灯条', icon: iconC1688_123618001 }, { name: 'LED轨道灯', icon: iconC1688_121192017 }, { name: '磁吸轨道灯', icon: iconC1688_201883804 }, { name: '格栅灯', icon: iconC1688_1034963 }, { name: 'LED豆胆灯', icon: iconC1688_121186009 }
  ],
  '专门用途灯具': [
    { name: '舞台灯', icon: iconC1688_1032295 }, { name: 'LED植物生长灯', icon: iconC1688_121192026 }, { name: '工矿灯', icon: iconC1688_1032299 }, { name: '其他专门用途灯具', icon: iconC1688_1034965 }, { name: '广告灯具', icon: iconC1688_1032290 }, { name: '红外线灯', icon: iconC1688_1033934 }, { name: '工艺装饰灯具', icon: iconC1688_10225 }, { name: '防爆灯', icon: iconC1688_1032288 }, { name: '激光灯', icon: iconC1688_126584002 }, { name: '台式杀菌灯', icon: iconC1688_123618012 }, { name: 'LED集鱼灯', icon: iconC1688_123622017 }, { name: '马桶杀菌灯', icon: iconC1688_201345719 }, { name: '感应灯', icon: iconC1688_126582001 }, { name: '摄影灯具', icon: iconC1688_1032296 }, { name: '挂式杀菌灯', icon: iconC1688_201331327 }, { name: '手持杀菌灯', icon: iconC1688_201340127 }, { name: '食品照明灯', icon: iconC1688_126586001 }, { name: '摇头灯', icon: iconC1688_126572002 }, { name: 'LED探照灯', icon: iconC1688_123644001 }, { name: 'LED油站灯', icon: iconC1688_123642001 }, { name: 'LED无影灯', icon: iconC1688_123612010 }, { name: '运动场馆灯具', icon: iconC1688_1032294 }, { name: '柔光灯', icon: iconC1688_126572003 }
  ],
  '灯具配附件': [
    { name: '灯头、灯座', icon: iconC1688_1032349 }, { name: '其他灯具配附件', icon: iconC1688_1032338 }, { name: '灯罩', icon: iconC1688_1032346 }, { name: '其它LED灯具配件', icon: iconC1688_121192033 }, { name: '灯控制器', icon: iconC1688_1036911 }, { name: '灯具套件', icon: iconC1688_1046922 }, { name: '灯柱灯杆', icon: iconC1688_1032347 }, { name: '支架', icon: iconC1688_1034976 }, { name: '灯具、灯杯外壳', icon: iconC1688_1034977 }, { name: 'LED灯具透镜', icon: iconC1688_123616012 }, { name: 'LED导光板', icon: iconC1688_121186014 }, { name: '镇流器', icon: iconC1688_1032342 }, { name: 'LED连接件', icon: iconC1688_123610006 }, { name: '触发器', icon: iconC1688_1034979 }, { name: 'LED灯具散热器', icon: iconC1688_121186013 }, { name: '启辉器', icon: iconC1688_1032344 }, { name: 'LED反光杯', icon: iconC1688_121192032 }, { name: '灯盘', icon: iconC1688_1032348 }, { name: 'LED电路板', icon: iconC1688_123616011 }, { name: '光源器', icon: iconC1688_1034978 }
  ],
  '独立光源': [
    { name: 'LED球泡灯', icon: iconC1688_1046759 }, { name: 'LED日光灯管', icon: iconC1688_1046762 }, { name: 'LED玉米灯', icon: iconC1688_1046763 }, { name: '其他LED光源', icon: iconC1688_121192016 }, { name: 'LED蜡烛灯', icon: iconC1688_1046821 }, { name: '杀菌灯管', icon: iconC1688_201346515 }, { name: 'LED灯杯', icon: iconC1688_121192011 }, { name: 'LED横插灯', icon: iconC1688_121192012 }, { name: 'LED PAR灯', icon: iconC1688_121192015 }, { name: 'LED米泡', icon: iconC1688_123616002 }, { name: '化妆镜灯泡', icon: iconC1688_201339717 }, { name: '杀菌玉米灯', icon: iconC1688_201340017 }, { name: '替换光源', icon: '📦' }
  ],
  '商业照明': [
    { name: 'LED面板灯', icon: iconC1688_1046765 }, { name: '商用吊线灯', icon: iconC1688_121192019 }, { name: 'LED应急灯', icon: iconC1688_123618011 }, { name: 'LED一体化支架灯', icon: iconC1688_123610002 }, { name: '美发转灯', icon: iconC1688_122938005 }, { name: '天棚灯', icon: iconC1688_123862004 }, { name: '展柜灯', icon: iconC1688_126580002 }, { name: '窗台灯', icon: iconC1688_126576003 }
  ],
  'LED驱动与控制': [
    { name: 'LED灯具控制器', icon: iconC1688_121190020 }, { name: 'LED驱动电源', icon: iconC1688_121188017 }, { name: '调光、调色器', icon: iconC1688_121188016 }, { name: '其他LED驱动与控制', icon: iconC1688_123618002 }, { name: 'LED控制系统', icon: iconC1688_123612006 }, { name: 'LED驱动IC', icon: iconC1688_123616013 }
  ],
  'LED封装器件': [
    { name: '贴片式LED灯珠', icon: iconC1688_122218011 }, { name: '直插式LED灯珠', icon: iconC1688_123608012 }, { name: '大功率LED灯珠', icon: iconC1688_123610014 }, { name: 'COB LED灯珠', icon: iconC1688_123618009 }, { name: 'RGB彩色LED灯珠', icon: iconC1688_125064002 }, { name: '其他LED灯珠', icon: iconC1688_123612013 }, { name: '芯片级封装灯珠', icon: iconC1688_123616017 }
  ],
  'LED显示屏': [
    { name: 'LED室内显示屏', icon: iconC1688_123622009 }, { name: 'LED户外显示屏', icon: iconC1688_123618005 }, { name: 'LED显示屏模组', icon: iconC1688_122274001 }, { name: '其他LED显示屏', icon: iconC1688_122218012 }, { name: 'LED显示屏控制卡', icon: iconC1688_122258003 }, { name: 'LED异型屏', icon: iconC1688_123610007 }, { name: 'LED广告机', icon: iconC1688_123622010 }, { name: 'LED点阵', icon: iconC1688_122268002 }, { name: 'LED显示屏电源', icon: iconC1688_123610008 }, { name: 'LED幕墙屏', icon: iconC1688_122278001 }, { name: 'LED显示屏控制软件', icon: iconC1688_122240007 }
  ],
  '白炽灯': [
    { name: '卤钨灯泡', icon: iconC1688_1032279 }, { name: '普通照明白炽灯', icon: iconC1688_1035280 }, { name: '其他白炽灯', icon: iconC1688_1035273 }, { name: '红外线灯泡', icon: iconC1688_1035275 }, { name: '指示灯泡', icon: iconC1688_1035274 }, { name: '微型灯泡', icon: iconC1688_1035279 }, { name: '聚光灯泡', icon: iconC1688_1035278 }, { name: '彩色灯泡', icon: iconC1688_1032285 }, { name: '摄影灯泡', icon: iconC1688_1032283 }, { name: '无影灯', icon: iconC1688_1035276 }
  ],
  '指示灯具': [
    { name: '应急指示灯具', icon: iconC1688_10223 }, { name: '设备指示灯', icon: iconC1688_1034968 }, { name: '信号灯', icon: iconC1688_1032284 }, { name: '航空障碍灯', icon: iconC1688_1032298 }, { name: '其他指示灯具', icon: iconC1688_10226 }
  ],
  '气体放电灯': [
    { name: '紫外线灯', icon: iconC1688_1032273 }, { name: '节能灯', icon: iconC1688_1036007 }, { name: '日光灯', icon: iconC1688_1037947 }, { name: '钠灯', icon: iconC1688_1032277 }, { name: '氙气灯', icon: iconC1688_10222 }, { name: '金卤灯', icon: iconC1688_1032275 }, { name: '氖灯', icon: iconC1688_1032274 }, { name: '汞灯', icon: iconC1688_1032276 }, { name: '其他气体放电灯', icon: iconC1688_1032266 }, { name: '冷阴极荧光灯', icon: iconC1688_1032286 }
  ],
  'LED广告标识': [
    { name: 'LED广告牌', icon: iconC1688_122276001 }, { name: 'LED发光字', icon: iconC1688_122264002 }, { name: 'LOGO灯/图案灯', icon: iconC1688_126584001 }, { name: 'LED灯箱', icon: iconC1688_122198006 }, { name: 'LED指示灯', icon: iconC1688_121192022 }, { name: 'LED告示牌', icon: iconC1688_122196009 }, { name: 'LED招牌', icon: iconC1688_123612007 }, { name: 'LED标识', icon: iconC1688_122268003 }, { name: 'LED信号灯', icon: iconC1688_123610016 }, { name: '其他LED广告标识', icon: iconC1688_123622008 }
  ],
  'LED照明模组': [
    { name: 'LED吸顶灯模组', icon: iconC1688_123618014 }, { name: 'LED路灯模组', icon: iconC1688_123616022 }, { name: '其他LED照明模组', icon: iconC1688_123612017 }, { name: 'LED球泡灯模组', icon: iconC1688_123622018 }, { name: 'LED筒灯模组', icon: iconC1688_123608013 }, { name: 'LED面板灯模组', icon: iconC1688_123616021 }, { name: '长条灯芯', icon: '📦' }
  ],
  '冷光源': [
    { name: 'EL冷光片', icon: iconC1688_1035256 }, { name: '其他冷光源', icon: iconC1688_1035255 }
  ],
  'LED背光源': [
    { name: '其他LED背光源', icon: iconC1688_122220007 }, { name: '小尺寸背光模组', icon: iconC1688_123620011 }, { name: '大尺寸背光模组', icon: iconC1688_122254004 }, { name: '中尺寸背光模组', icon: iconC1688_123620012 }
  ],
  '其他照明工业': [
    { name: '其他照明工业', icon: iconC1688_1034962 }
  ],
  '其他LED': [
    { name: '其他LED系列产品', icon: iconC1688_1039216 }, { name: 'LED控制器', icon: iconC1688_122258004 }, { name: '照明器材代理加盟', icon: iconC1688_1034895 }
  ],
  '电光源材料': [
    { name: '灯管、泡壳', icon: iconC1688_1035253 }, { name: '其他电光源材料', icon: iconC1688_1035251 }, { name: '灯丝', icon: iconC1688_1032345 }, { name: '荧光粉、电子粉', icon: iconC1688_1035254 }
  ],
  'OLED': [
    { name: 'OLED显示屏', icon: iconC1688_122198007 }, { name: 'OLED照明', icon: iconC1688_123616016 }, { name: '其他OLED', icon: iconC1688_123612014 }
  ],
  '库存照明器材': [
    { name: '库存照明器材', icon: iconC1688_1034980 }
  ],
  'LED生产及检测设备': [
    { name: '其他LED生产及检测设备', icon: iconC1688_123610011 }
  ],
  'LED原料与辅料': [
    { name: 'LED支架', icon: iconC1688_122280001 }, { name: '其他LED原料与辅料', icon: iconC1688_123622005 }, { name: 'LED透镜', icon: iconC1688_122222005 }, { name: 'LED基板', icon: iconC1688_123608016 }
  ],
  'LED配套服务': [
    { name: '其他LED配套服务', icon: iconC1688_123622016 }, { name: '照明设计', icon: iconC1688_123620014 }, { name: 'LED测试服务', icon: iconC1688_123610012 }
  ],
  '照明器材项目合作': [
    { name: '照明器材项目合作', icon: iconC1688_1034981 }
  ],
  'LED外延及芯片': [
    { name: 'LED蓝光芯片', icon: iconC1688_123616007 }, { name: 'LED黄光芯片', icon: iconC1688_123616008 }
  ],
  '电池': [
    { name: '锂电池', icon: iconC1688_10206 }, { name: '干电池', icon: iconC1688_155 }, { name: '电池配件及材料', icon: iconC1688_1032300 }, { name: '纽扣电池', icon: iconC1688_1032301 }, { name: '光电池', icon: iconC1688_10205 }, { name: '镍氢电池', icon: iconC1688_1032307 }, { name: '蓄电池', icon: iconC1688_1009 }, { name: '充电电池', icon: iconC1688_1032303 }, { name: '镍镉电池', icon: iconC1688_1032306 }, { name: '其他电池', icon: iconC1688_10207 }
  ],
  '电源': [
    { name: '其他电源', icon: iconC1688_1035901 }, { name: '逆变电源(逆变器)', icon: iconC1688_1042959 }, { name: '适配器', icon: iconC1688_127448001 }, { name: '开关电源', icon: iconC1688_522 }, { name: 'UPS（不间断）电源', icon: iconC1688_124952008 }, { name: '稳压电源', icon: iconC1688_1043447 }, { name: '应急电源', icon: iconC1688_1035902 }, { name: '充电电源', icon: iconC1688_126568002 }, { name: '线性电源', icon: iconC1688_1042956 }, { name: '变频电源', icon: iconC1688_1035904 }, { name: '模块式开关电源', icon: iconC1688_127894004 }
  ],
  '插座': [
    { name: '接线插座', icon: iconC1688_1036071 }, { name: '转换插座', icon: iconC1688_1035245 }, { name: '墙壁插座', icon: iconC1688_1036072 }, { name: '桌面插座', icon: iconC1688_1036074 }, { name: '插座配件', icon: iconC1688_1036078 }, { name: 'WIFI智能插座', icon: iconC1688_125070002 }, { name: '其他插座', icon: iconC1688_1035244 }, { name: '工业插座', icon: iconC1688_1036076 }, { name: '音频、视频插座', icon: iconC1688_1035246 }, { name: '定时器插座', icon: iconC1688_1036077 }, { name: '机柜插座', icon: iconC1688_1036073 }, { name: '轨道插座', icon: iconC1688_202051413 }, { name: '地面插座', icon: iconC1688_1036075 }, { name: 'USB插座', icon: iconC1688_126580001 }, { name: '快充插座', icon: iconC1688_202058507 }, { name: 'PCB插座', icon: iconC1688_1035247 }, { name: '剃须插座', icon: iconC1688_127894003 }
  ],
  '电线、电缆': [
    { name: '电源线', icon: iconC1688_1035811 }, { name: '电子线', icon: iconC1688_1035812 }, { name: '电力电缆', icon: iconC1688_10201 }, { name: '绝缘导线', icon: iconC1688_1034995 }, { name: '音频线、视频线', icon: iconC1688_1034994 }, { name: '其他电线、电缆', icon: iconC1688_10202 }, { name: '电气设备用电缆', icon: iconC1688_10200 }, { name: '网管', icon: iconC1688_1036826 }, { name: '控制电缆', icon: iconC1688_1036066 }, { name: '线盘', icon: iconC1688_1036653 }, { name: '漆包线', icon: iconC1688_10199 }, { name: '裸电线', icon: iconC1688_10198 }, { name: '射频电缆', icon: iconC1688_1036070 }, { name: '线缆接线盒', icon: iconC1688_127766005 }, { name: '护套软管', icon: iconC1688_127156001 }, { name: '特种电缆', icon: iconC1688_1036068 }, { name: '穿管器', icon: iconC1688_1036652 }, { name: '电缆附件', icon: iconC1688_127756004 }, { name: '排线', icon: iconC1688_1036063 }, { name: '铜线', icon: iconC1688_201232213 }, { name: '通讯电缆', icon: iconC1688_50912 }, { name: '光纤电缆', icon: iconC1688_1036069 }, { name: '补偿导线', icon: iconC1688_124278004 }, { name: '同轴电缆', icon: iconC1688_1036065 }, { name: '信号电缆', icon: iconC1688_1036064 }, { name: '充电桩线缆', icon: iconC1688_202056805 }, { name: '仪表电缆', icon: iconC1688_1036067 }
  ],
  '开关': [
    { name: '遥控开关', icon: iconC1688_1034992 }, { name: '按钮开关', icon: iconC1688_1032319 }, { name: '智能开关', icon: iconC1688_127752005 }, { name: '船型开关', icon: iconC1688_1034987 }, { name: '感应开关', icon: iconC1688_1036657 }, { name: '墙壁开关', icon: iconC1688_1032315 }, { name: '温控开关', icon: iconC1688_1034984 }, { name: '轻触开关', icon: iconC1688_1035898 }, { name: '微动开关', icon: iconC1688_1032316 }, { name: '其他开关', icon: iconC1688_1032311 }, { name: '钮子开关', icon: iconC1688_1034991 }, { name: '浮球开关', icon: iconC1688_1034989 }, { name: '行程开关(限位开关)', icon: iconC1688_1032320 }, { name: '电动工具开关', icon: iconC1688_1034993 }, { name: '拨动开关', icon: iconC1688_1034983 }, { name: '脚踏开关', icon: iconC1688_1032312 }, { name: '压力开关', icon: iconC1688_1032318 }, { name: '接近开关', icon: iconC1688_1032322 }, { name: '调速开关', icon: iconC1688_1034985 }, { name: '光电开关', icon: iconC1688_1032317 }, { name: '隔离开关(刀开关)', icon: iconC1688_1032323 }, { name: '旋转开关', icon: iconC1688_1034986 }, { name: '转换开关(组合开关)', icon: iconC1688_1032324 }, { name: '控制开关（保护开关）', icon: iconC1688_201218927 }, { name: '波段开关', icon: iconC1688_1034988 }, { name: '震动开关', icon: iconC1688_1035899 }, { name: '薄膜开关', icon: iconC1688_1034982 }, { name: '漏电保护开关', icon: iconC1688_201220927 }, { name: '流量开关', icon: iconC1688_1034990 }, { name: '倒顺开关', icon: iconC1688_1032314 }, { name: 'wifi开关', icon: iconC1688_127766004 }, { name: '直键开关', icon: iconC1688_1035900 }, { name: '负荷开关', icon: iconC1688_1032325 }, { name: '复位开关(点开关)', icon: iconC1688_1032313 }, { name: '复合开关', icon: iconC1688_201232216 }
  ],
  '充电器': [
    { name: '电池充电器', icon: iconC1688_1032354 }, { name: '其他充电器', icon: iconC1688_1032350 }, { name: '电动车充电器', icon: iconC1688_1032352 }, { name: '大型充电机', icon: iconC1688_1033573 }, { name: '太阳能充电器', icon: iconC1688_1042665 }, { name: '应急充电器', icon: iconC1688_1032351 }
  ],
  '低压电器': [
    { name: '接线端子', icon: iconC1688_126566003 }, { name: '微型断路器（小型断路器）', icon: iconC1688_124194007 }, { name: '双电源自动转换开关ATSE', icon: iconC1688_127092001 }, { name: '低压接触器', icon: iconC1688_1032251 }, { name: '微型漏电断路器', icon: iconC1688_201206403 }, { name: '浪涌保护器', icon: iconC1688_127874002 }, { name: '调速器', icon: iconC1688_1036546 }, { name: '时间继电器（低压电器）', icon: iconC1688_127098001 }, { name: '低压熔断器', icon: iconC1688_1032252 }, { name: '塑壳式断路器', icon: iconC1688_124256003 }, { name: '低压指示灯', icon: iconC1688_126576001 }, { name: '固态继电器（低压电器）', icon: iconC1688_127104001 }, { name: '蜂鸣器', icon: iconC1688_126578001 }, { name: '低压电容器', icon: iconC1688_127778005 }, { name: '保险丝', icon: iconC1688_201606402 }, { name: '稳压器', icon: iconC1688_202051711 }, { name: '其他低压电器', icon: iconC1688_1032248 }, { name: '中间继电器（低压电器）', icon: iconC1688_127100001 }, { name: '其他断路器', icon: iconC1688_10190 }, { name: '软启动器', icon: iconC1688_127896002 }, { name: '工业连接器（低压电器）', icon: iconC1688_126570004 }, { name: '其他继电器（低压电气）', icon: iconC1688_201604501 }, { name: '电位器（低压电器）', icon: iconC1688_127900001 }, { name: '启动器', icon: iconC1688_1032250 }, { name: '塑壳漏电断路器', icon: iconC1688_127094001 }, { name: '汽车继电器（低压电气）', icon: iconC1688_201576823 }, { name: '电动机保护用断路器', icon: iconC1688_125274014 }, { name: '温度控制继电器', icon: iconC1688_127866002 }, { name: '热继电器（低压电器）', icon: iconC1688_127096001 }, { name: '液位继电器（低压电器）', icon: iconC1688_127090002 }, { name: '计数继电器', icon: iconC1688_201228823 }, { name: '安全继电器（低压电气）', icon: iconC1688_201579414 }, { name: '电抗器', icon: iconC1688_1035013 }, { name: '信号继电器（低压电气）', icon: iconC1688_201580821 }, { name: '断路器附件', icon: iconC1688_127898001 }, { name: '接触器附件', icon: iconC1688_201600202 }, { name: '小型继电器', icon: iconC1688_201575317 }, { name: '马达继电器', icon: iconC1688_201569417 }, { name: '脱扣器', icon: iconC1688_1036547 }, { name: '功率因数监测继电器', icon: iconC1688_127868005 }, { name: '电流继电器（低压电器）', icon: iconC1688_127102001 }, { name: '电压继电器（低压电器）', icon: iconC1688_127902001 }, { name: '电力保护继电器', icon: iconC1688_201571025 }, { name: '舌簧继电器', icon: iconC1688_201568930 }, { name: '框架式断路器（万能式）', icon: iconC1688_124190004 }, { name: '直流继电器（低压电气）', icon: iconC1688_201578725 }, { name: '气体继电器', icon: iconC1688_201568221 }, { name: '继电器配件', icon: iconC1688_201575224 }, { name: '电磁继电器（低压电气）', icon: iconC1688_201571323 }, { name: '智慧用电系统', icon: iconC1688_127888003 }, { name: '正反转继电器（低压电器）', icon: iconC1688_127094002 }, { name: '低压开关柜', icon: iconC1688_1032265 }, { name: '压力继电器（低压电气）', icon: iconC1688_201575122 }, { name: '光耦继电器（低压电气）', icon: iconC1688_201579518 }
  ],
  '电热设备': [
    { name: '电热膜', icon: iconC1688_1035028 }, { name: '电热片', icon: iconC1688_1035020 }, { name: '电热管、发热管', icon: iconC1688_1035033 }, { name: '其他电热设备', icon: iconC1688_1035016 }, { name: '电热带', icon: iconC1688_1035029 }, { name: '电热板', icon: iconC1688_1035031 }, { name: '电热器', icon: iconC1688_1035027 }, { name: '电热线', icon: iconC1688_1035019 }, { name: '发热芯', icon: iconC1688_1035021 }, { name: '电热丝', icon: iconC1688_1035030 }, { name: '实验电炉', icon: iconC1688_1035023 }, { name: '工业烤箱', icon: iconC1688_1035018 }, { name: '电热圈', icon: iconC1688_1035026 }, { name: '工业电炉', icon: iconC1688_1035025 }, { name: '电热盘、发热盘', icon: iconC1688_1035032 }, { name: '熔锡炉', icon: iconC1688_1035024 }, { name: '伴热设备', icon: iconC1688_1035022 }, { name: '硅碳棒', icon: iconC1688_1035017 }, { name: '温控器', icon: iconC1688_202147943 }
  ],
  '电动机': [
    { name: '微型电动机', icon: iconC1688_10231 }, { name: '机械设备用电动机', icon: iconC1688_1032310 }, { name: '特殊电机', icon: iconC1688_10203 }, { name: '家电用电动机', icon: iconC1688_1032309 }, { name: '电动机配件', icon: iconC1688_1036654 }, { name: '电动车用电动机', icon: iconC1688_10229 }, { name: '碳刷、电刷', icon: iconC1688_1035651 }, { name: '电机控制柜', icon: iconC1688_201218627 }, { name: '电动工具用电动机', icon: iconC1688_10230 }, { name: '其他电动机', icon: iconC1688_10232 }, { name: '电动机保护器', icon: iconC1688_1032308 }
  ],
  '绝缘材料': [
    { name: '绝缘套管', icon: iconC1688_1035228 }, { name: '电工胶带', icon: iconC1688_1032990 }, { name: '绝缘垫片', icon: iconC1688_1035222 }, { name: '绝缘板', icon: iconC1688_1035223 }, { name: '其他绝缘材料', icon: iconC1688_1032260 }, { name: '绝缘隔离柱', icon: iconC1688_1035227 }, { name: '绝缘子', icon: iconC1688_1035226 }, { name: '绝缘带', icon: iconC1688_1035225 }, { name: '云母片', icon: iconC1688_1035224 }, { name: '环氧板', icon: iconC1688_201936002 }
  ],
  '充电桩': [
    { name: '便携式充电桩', icon: iconC1688_201332814 }, { name: '家用充电桩', icon: iconC1688_201345518 }, { name: '汽车充电桩', icon: iconC1688_201347604 }, { name: '充电桩方案', icon: iconC1688_201335426 }, { name: '新能源充电桩', icon: iconC1688_201347104 }, { name: '电动自行车充电桩', icon: iconC1688_201339311 }, { name: '防雨充电桩', icon: iconC1688_201338521 }, { name: '共享式充电桩', icon: iconC1688_201339425 }, { name: '户外充电桩', icon: iconC1688_201330115 }, { name: '快速充电桩', icon: iconC1688_201345621 }
  ],
  '插头': [
    { name: '电源插头', icon: iconC1688_1035243 }, { name: '音频、视频插头', icon: iconC1688_1035241 }, { name: '工业插头', icon: iconC1688_201228012 }, { name: '其他插头', icon: iconC1688_1035240 }, { name: 'Type-C插头', icon: iconC1688_202058709 }
  ],
  '配电输电设备': [
    { name: '配电箱', icon: iconC1688_1412 }, { name: '桥架', icon: iconC1688_10216 }, { name: '接线盒', icon: iconC1688_127302003 }, { name: '配电柜', icon: iconC1688_1034996 }, { name: '冷压端子', icon: iconC1688_202036011 }, { name: '工业机柜', icon: iconC1688_202051414 }, { name: '其他配电输电设备', icon: iconC1688_1032261 }, { name: '箱式变电站', icon: iconC1688_1035001 }, { name: '配电箱端子', icon: iconC1688_127868004 }, { name: '电源柜', icon: iconC1688_1032262 }, { name: '补偿装置', icon: iconC1688_1032263 }, { name: '配电器', icon: iconC1688_1034997 }, { name: '配电屏', icon: iconC1688_1034998 }, { name: '配电盘', icon: iconC1688_1034999 }
  ],
  '发电机、发电机组': [
    { name: '柴油发电机组', icon: iconC1688_1032364 }, { name: '发电机组零部件', icon: iconC1688_1032356 }, { name: '其他发电机、发电机组', icon: iconC1688_1032355 }, { name: '汽油发电机组', icon: iconC1688_1032363 }, { name: '燃气发电机组', icon: iconC1688_1032362 }, { name: '同步发电机', icon: iconC1688_1033684 }, { name: '异步发电机', icon: iconC1688_1033683 }
  ],
  '工控系统及装备': [
    { name: 'PLC', icon: iconC1688_1035239 }, { name: '其他工控系统及装备', icon: iconC1688_1035234 }, { name: '伺服电机', icon: iconC1688_127894006 }, { name: '保护器', icon: iconC1688_1035813 }, { name: '伺服驱动器', icon: iconC1688_127886004 }, { name: '伺服定位系统', icon: iconC1688_1035236 }, { name: '人机界面', icon: iconC1688_1035235 }, { name: '振动盘', icon: iconC1688_1035238 }, { name: 'PLC编程控制器', icon: iconC1688_202052112 }, { name: '可编程控制器通讯模块', icon: iconC1688_201090001 }, { name: '可编程控制器中央处理器', icon: iconC1688_201068002 }, { name: '工控一体机', icon: iconC1688_202031404 }, { name: '工控主板', icon: iconC1688_202063106 }, { name: '可编程控制器IO模块', icon: iconC1688_201076001 }
  ],
  '变压器': [
    { name: '电源变压器', icon: iconC1688_1048234 }, { name: '隔离变压器', icon: iconC1688_1048253 }, { name: '调压变压器', icon: iconC1688_1048266 }, { name: '油浸式变压器', icon: iconC1688_127744002 }, { name: '控制变压器', icon: iconC1688_1048240 }, { name: '干式变压器', icon: iconC1688_127786001 }, { name: '电子变压器', icon: iconC1688_1048251 }, { name: '照明变压器', icon: iconC1688_1048261 }, { name: '稳压变压器', icon: iconC1688_1048254 }, { name: '其他变压器', icon: iconC1688_1048267 }, { name: '配电变压器', icon: iconC1688_1035000 }, { name: '音频变压器', icon: iconC1688_1048265 }, { name: '电力变压器', icon: iconC1688_1048231 }, { name: '矿用变压器', icon: iconC1688_1048250 }, { name: '脉冲变压器', icon: iconC1688_1048258 }, { name: '电炉变压器', icon: iconC1688_1048252 }, { name: '试验变压器', icon: iconC1688_1048236 }, { name: '恒压变压器', icon: iconC1688_1048262 }, { name: '电焊变压器', icon: iconC1688_1048260 }
  ],
  '通信线缆': [
    { name: '网络线', icon: iconC1688_1033941 }, { name: '光缆', icon: iconC1688_1033942 }, { name: '其他通信线缆', icon: iconC1688_1033939 }, { name: '电话线', icon: iconC1688_1033940 }
  ],
  '变频器': [
    { name: '标准变频器', icon: iconC1688_127890002 }, { name: '其他变频器', icon: iconC1688_1038209 }, { name: '变频器操作面板', icon: iconC1688_127894005 }, { name: '变频器控制单元', icon: iconC1688_127876003 }, { name: '变频器功率模块', icon: iconC1688_127874003 }
  ],
  '库存电工电气产品': [
    { name: '库存电工电气产品', icon: iconC1688_515 }
  ],
  '电工电气辅材': [
    { name: '行线槽', icon: iconC1688_127894002 }, { name: '电气联接', icon: iconC1688_125070012 }, { name: '线束扎带', icon: iconC1688_125062019 }, { name: '导线管及接头', icon: iconC1688_125068006 }, { name: '母线槽', icon: iconC1688_202059107 }, { name: '导电材料', icon: iconC1688_127746004 }, { name: '铁芯/非晶/磁性材料', icon: iconC1688_127782004 }
  ],
  '电力金具': [
    { name: '线夹', icon: iconC1688_127746005 }, { name: '连接金具', icon: iconC1688_127740008 }, { name: '固定金具', icon: iconC1688_127778006 }, { name: '防护金具', icon: iconC1688_127786002 }, { name: '悬吊金具', icon: iconC1688_127756005 }, { name: '接续金具', icon: iconC1688_127780003 }, { name: '锚固金具', icon: iconC1688_127762003 }, { name: '接触金具', icon: iconC1688_127782005 }
  ],
  '高压电器': [
    { name: '高压断路器', icon: iconC1688_1032258 }, { name: '高压熔断器', icon: iconC1688_1032259 }, { name: '高压成套电器', icon: iconC1688_1032256 }, { name: '互感器', icon: iconC1688_127106001 }, { name: '避雷器', icon: iconC1688_127108001 }, { name: '高压开关柜', icon: iconC1688_1032264 }, { name: '其他高压电器', icon: iconC1688_1032254 }, { name: '电缆分接箱', icon: iconC1688_1036544 }, { name: '高压接触器', icon: iconC1688_1032257 }, { name: '高压接地开关', icon: iconC1688_1036545 }
  ],
  '变送器': [
    { name: '压力变送器', icon: iconC1688_1033919 }, { name: '露点变送器', icon: '📦' }, { name: '温湿度变送器', icon: iconC1688_1033924 }, { name: '液位变送器', icon: iconC1688_1036202 }, { name: '差压变送器', icon: iconC1688_1033918 }, { name: '其他变送器', icon: iconC1688_1036197 }, { name: '电量变送器', icon: iconC1688_1036200 }, { name: '流量变送器', icon: iconC1688_1033912 }
  ],
  '电工电器成套设备': [
    { name: '其他电工电器设备', icon: iconC1688_1035907 }, { name: '高压环网柜', icon: iconC1688_127754004 }, { name: '电缆分支箱', icon: iconC1688_127770005 }, { name: '授权柜', icon: iconC1688_127772007 }
  ],
  '工业机器人': [
    { name: '协作机器人', icon: iconC1688_125296001 }, { name: '关节型机器人', icon: iconC1688_125264018 }, { name: '线性机器人', icon: iconC1688_125294001 }, { name: '并联机器人', icon: iconC1688_125278010 }
  ],
  '中高压电力产品': [
    { name: '电缆终端', icon: iconC1688_125276008 }, { name: '电缆中间接头', icon: iconC1688_125294002 }, { name: '电缆插拔头', icon: iconC1688_125270021 }, { name: '电缆分支器', icon: iconC1688_125276009 }
  ],
  '主令电器': [
    { name: '传感器开关', icon: iconC1688_127878003 }, { name: '其他主令电器', icon: iconC1688_1032249 }, { name: '遥感式按钮', icon: iconC1688_127878002 }, { name: 'ID钥匙开关', icon: iconC1688_127864002 }
  ],
  '电工电气项目合作': [
    { name: '电工电气项目合作', icon: iconC1688_290305 }
  ],
  '电磁铁': [
    { name: '阀用电磁铁', icon: iconC1688_201217934 }
  ],
  '阀用电磁铁（新）': [
    { name: '阀用电磁铁（新）', icon: iconC1688_201223340 }
  ],
  '变阻器': [
    { name: '频敏变阻器', icon: iconC1688_201219526 }
  ],
  '手部防护': [
    { name: '通用手套', icon: iconC1688_123934006 }, { name: '一次性防护手套', icon: iconC1688_123934005 }, { name: '其他手部防护', icon: iconC1688_1033213 }, { name: '防割手套', icon: iconC1688_123924011 }, { name: '焊工手套', icon: iconC1688_123936002 }, { name: '医用手套', icon: iconC1688_201575118 }, { name: '防化手套', icon: iconC1688_123936001 }, { name: '防静电手套', icon: iconC1688_123932008 }, { name: '耐高温手套', icon: iconC1688_123926003 }, { name: '绝缘手套', icon: iconC1688_123932005 }, { name: '耐低温手套', icon: iconC1688_123930005 }, { name: '防割护臂手套', icon: iconC1688_202146254 }
  ],
  '交通安全设施': [
    { name: '防护栏', icon: iconC1688_1033226 }, { name: '交通安全服装', icon: iconC1688_1033229 }, { name: '反光材料', icon: iconC1688_1035639 }, { name: '道路减速设备', icon: iconC1688_1033227 }, { name: '防撞设施', icon: iconC1688_1033225 }, { name: '路障', icon: iconC1688_1033224 }, { name: '其他交通安全设施', icon: iconC1688_1033222 }, { name: '声屏障', icon: iconC1688_201275448 }, { name: '示警桩', icon: iconC1688_202032506 }, { name: '安全凸面镜', icon: iconC1688_1033223 }, { name: '驱鸟器', icon: iconC1688_201828501 }, { name: '道钉', icon: iconC1688_1036742 }, { name: '道闸', icon: iconC1688_201810102 }, { name: '交通指挥棒', icon: iconC1688_202026407 }, { name: '水马', icon: iconC1688_202028802 }, { name: '道口标柱', icon: iconC1688_202037202 }, { name: '升降路桩', icon: iconC1688_202036302 }, { name: '斜坡垫', icon: iconC1688_202183601 }, { name: '示警墩', icon: iconC1688_202029104 }, { name: '可导向防撞垫', icon: iconC1688_202027203 }, { name: '防眩板', icon: iconC1688_202030902 }, { name: '线形诱导标', icon: iconC1688_202034503 }, { name: '道路反光玻璃微珠', icon: iconC1688_202027003 }, { name: '隧道轮廓带', icon: iconC1688_202035303 }
  ],
  '足部防护': [
    { name: '防砸防刺穿鞋', icon: iconC1688_124158006 }, { name: '防静电鞋', icon: iconC1688_1036663 }, { name: '其他足部防护', icon: iconC1688_1033212 }, { name: '绝缘鞋', icon: iconC1688_124158004 }, { name: '防护靴', icon: iconC1688_124152008 }, { name: '厨师鞋', icon: iconC1688_202156328 }, { name: '防尘鞋', icon: iconC1688_124162004 }, { name: '防化鞋', icon: iconC1688_124158005 }
  ],
  '呼吸防护': [
    { name: '防毒面具', icon: iconC1688_124018008 }, { name: '一次性口罩', icon: iconC1688_124014012 }, { name: '防尘口罩', icon: iconC1688_124000011 }, { name: '医用口罩', icon: iconC1688_201568525 }, { name: '其他呼吸防护', icon: iconC1688_1035650 }, { name: '口罩垫片', icon: iconC1688_201304428 }, { name: '口罩呼吸阀', icon: iconC1688_201303725 }, { name: '口罩鼻梁条', icon: iconC1688_201301525 }
  ],
  '安防监控设备': [
    { name: '监控摄像机', icon: iconC1688_1033205 }, { name: '监控器支架', icon: iconC1688_1033196 }, { name: '云台', icon: iconC1688_1033197 }, { name: '集成监控系统', icon: iconC1688_1033194 }, { name: '其他周边配件', icon: iconC1688_1041268 }, { name: '其他监控器材及系统', icon: iconC1688_1033193 }, { name: '编码器', icon: iconC1688_1033199 }, { name: '监控主机', icon: iconC1688_1033195 }, { name: '监视器', icon: iconC1688_1033203 }, { name: '护罩、球罩', icon: iconC1688_1033198 }, { name: '矩阵', icon: iconC1688_1033200 }, { name: '画面处理器', icon: iconC1688_1033202 }, { name: '智能球', icon: iconC1688_1041267 }
  ],
  '工业及商用清洁': [
    { name: '其他清洗、清理设备', icon: iconC1688_1034323 }, { name: '环卫垃圾桶', icon: iconC1688_1034306 }, { name: '过滤棉', icon: iconC1688_1036590 }, { name: '超声波清洗设备', icon: iconC1688_1034329 }, { name: '清洗、清理设备配附件', icon: iconC1688_1045451 }, { name: '洗地机', icon: iconC1688_1034325 }, { name: '高压水流清洗机', icon: iconC1688_1034328 }, { name: '扫地机', icon: iconC1688_1034324 }, { name: '工业吸尘设备', icon: iconC1688_1034330 }, { name: '商用洗碗机', icon: iconC1688_1036833 }, { name: '蒸汽清洗机', icon: iconC1688_1034326 }, { name: '加香机、清洗机', icon: iconC1688_1036830 }, { name: '抛丸清理机', icon: iconC1688_1034327 }, { name: '生活饮用水处理设备', icon: iconC1688_1032567 }, { name: '百洁垫', icon: iconC1688_126696002 }
  ],
  '安全网': [
    { name: '遮阳网', icon: iconC1688_201371905 }, { name: '其他安全网', icon: iconC1688_1033208 }, { name: '安全平网', icon: iconC1688_201383402 }, { name: '养殖网', icon: iconC1688_201379423 }, { name: '盖土网', icon: iconC1688_201383601 }, { name: '建筑安全网', icon: iconC1688_201379405 }, { name: '封车网', icon: iconC1688_201379505 }, { name: '攀爬网', icon: iconC1688_201384513 }, { name: '防鸟网', icon: iconC1688_201382120 }, { name: '井盖网', icon: iconC1688_201382703 }, { name: '防风、抑尘网', icon: iconC1688_201379115 }, { name: '大棚网', icon: iconC1688_201384421 }, { name: '防盗网', icon: iconC1688_201384420 }, { name: '防坠网', icon: iconC1688_201863302 }, { name: '爬架网', icon: iconC1688_201376303 }, { name: '防蚊网', icon: iconC1688_201374925 }, { name: '爬藤网', icon: iconC1688_201381316 }, { name: '防草网', icon: iconC1688_201371407 }
  ],
  '消防设备': [
    { name: '灭火器', icon: iconC1688_201810601 }, { name: '其他消防设备', icon: iconC1688_1033217 }, { name: '灭火器材', icon: iconC1688_1033219 }, { name: '防火设备', icon: iconC1688_1033221 }, { name: '消防水带', icon: iconC1688_202033903 }, { name: '消防箱', icon: iconC1688_202028803 }, { name: '消防栓', icon: iconC1688_201449601 }, { name: '消防喷头', icon: iconC1688_202026902 }, { name: '灭火毯', icon: iconC1688_202152329 }, { name: '智慧消防', icon: iconC1688_201828401 }, { name: '报警设备', icon: iconC1688_1041281 }, { name: '消防枪', icon: iconC1688_202035302 }, { name: '消防自救呼吸器', icon: iconC1688_202147040 }, { name: '火警探测', icon: iconC1688_1041280 }, { name: '消防炮', icon: iconC1688_202034903 }, { name: '消防沙箱', icon: iconC1688_202176811 }, { name: '消防接口', icon: iconC1688_202026303 }, { name: '火灾报警按纽', icon: iconC1688_202030502 }, { name: '消防桶', icon: iconC1688_202148341 }, { name: '防火架', icon: iconC1688_202027105 }, { name: '灭火球', icon: iconC1688_202181901 }
  ],
  '听力防护': [
    { name: '防护耳塞', icon: iconC1688_124194001 }, { name: '防护耳罩', icon: iconC1688_124186004 }, { name: '其他听力防护', icon: iconC1688_1033215 }
  ],
  '救生器材': [
    { name: '其他救生器材', icon: iconC1688_3006 }, { name: '救生衣', icon: iconC1688_201372917 }, { name: '救援担架', icon: iconC1688_202036103 }, { name: '救生圈', icon: iconC1688_201375322 }, { name: '救生绳', icon: iconC1688_201379515 }, { name: '救生浮标', icon: iconC1688_201380823 }, { name: '隔绝式压缩氧气自救器', icon: iconC1688_202146145 }, { name: '救生夹板', icon: iconC1688_202170501 }, { name: '救生手环', icon: iconC1688_202173904 }
  ],
  '防静电产品': [
    { name: '无尘纸、无尘布', icon: iconC1688_1036662 }, { name: '防静电垫', icon: iconC1688_1036666 }, { name: '防静电工具', icon: iconC1688_1035286 }, { name: '擦拭棒', icon: iconC1688_124680002 }, { name: '防静电手套、腕带', icon: iconC1688_1036665 }, { name: '静电消除、发生器', icon: iconC1688_1036668 }, { name: '其他防静电产品', icon: iconC1688_1032245 }, { name: '防静电椅', icon: iconC1688_1036739 }, { name: '防静电包装材料', icon: iconC1688_1036661 }, { name: '防静电帘', icon: iconC1688_1036667 }, { name: '防静电服及配件', icon: iconC1688_1036664 }, { name: '防静电板', icon: iconC1688_1036660 }, { name: '离子风枪', icon: iconC1688_1035285 }, { name: '离子风棒', icon: iconC1688_1035284 }, { name: '防静电刷', icon: iconC1688_1036740 }, { name: '离子风蛇', icon: iconC1688_1046809 }, { name: '工业湿巾', icon: iconC1688_124680003 }
  ],
  '报警器': [
    { name: '报警探测器', icon: iconC1688_1033192 }, { name: '其他报警器', icon: iconC1688_1042513 }, { name: '报警配件', icon: iconC1688_1033191 }, { name: '报警主机', icon: iconC1688_1033187 }, { name: '紧急按钮报警器', icon: iconC1688_202148960 }, { name: '火灾报警器', icon: iconC1688_202168609 }, { name: '漏水报警器', icon: iconC1688_202174403 }, { name: '气体泄漏报警器', icon: iconC1688_202174605 }, { name: '防盗防撬报警器', icon: iconC1688_202152648 }
  ],
  '身体防护': [
    { name: '其他身体防护', icon: iconC1688_1033211 }, { name: '防静电服', icon: iconC1688_124020009 }, { name: '消防服', icon: iconC1688_124000013 }, { name: '防尘服', icon: iconC1688_124014014 }, { name: '劳保服', icon: iconC1688_201306234 }, { name: '电焊服', icon: iconC1688_124000014 }, { name: '防化服', icon: iconC1688_124022011 }, { name: '医用防护服', icon: iconC1688_124022012 }, { name: '隔热服', icon: iconC1688_124020008 }, { name: '防刺服', icon: iconC1688_202150725 }
  ],
  '头部防护': [
    { name: '其他头部防护', icon: iconC1688_124152005 }, { name: '无纺布帽', icon: iconC1688_124154005 }, { name: '塑料安全帽', icon: iconC1688_124162001 }, { name: '玻璃钢安全帽', icon: iconC1688_124158003 }, { name: '棉安全帽', icon: iconC1688_1033210 }, { name: 'abs安全帽', icon: iconC1688_201894801 }
  ],
  '家居智能': [
    { name: '智能家居', icon: iconC1688_1041390 }, { name: '其他家居智能产品', icon: iconC1688_1041392 }, { name: '智能锁', icon: iconC1688_1041391 }
  ],
  '自然灾害防护': [
    { name: '安保防卫用品', icon: iconC1688_10102 }, { name: '其他自然灾害防护', icon: iconC1688_3018 }, { name: '防汛沙袋', icon: iconC1688_201331806 }, { name: '挡水板', icon: iconC1688_201336902 }, { name: '吸水膨胀袋', icon: iconC1688_201333002 }, { name: '防汛铅丝', icon: iconC1688_201334603 }, { name: '挡鼠板', icon: iconC1688_202027004 }, { name: '防汛编织袋', icon: iconC1688_201337901 }, { name: '生命探测器', icon: iconC1688_202036303 }, { name: '防汛土工布', icon: iconC1688_201337801 }, { name: '防汛滤垫', icon: iconC1688_201338001 }
  ],
  '坠落防护': [
    { name: '安全绳', icon: iconC1688_124194002 }, { name: '安全带', icon: iconC1688_124196001 }, { name: '其他坠落防护', icon: iconC1688_1033209 }, { name: '缓冲绳', icon: iconC1688_124188003 }
  ],
  '智能卡': [
    { name: '射频卡', icon: iconC1688_1033171 }, { name: 'IC卡', icon: iconC1688_1033172 }, { name: '其他智能卡', icon: iconC1688_1033169 }, { name: '磁卡', icon: iconC1688_1033173 }, { name: '条码卡', icon: iconC1688_1033170 }
  ],
  '楼宇对讲设备': [
    { name: '门铃', icon: iconC1688_1033185 }, { name: '可视对讲', icon: iconC1688_1033184 }, { name: '非可视对讲', icon: iconC1688_1033183 }, { name: '其他楼宇对讲设备', icon: iconC1688_1033182 }
  ],
  '防盗报警设备': [
    { name: '个人报警器', icon: iconC1688_1033188 }, { name: '防盗标签', icon: iconC1688_1036822 }, { name: '集成防盗报警系统', icon: iconC1688_3008 }, { name: '其他防盗、报警器材及系统', icon: iconC1688_1033186 }, { name: '保险柜', icon: iconC1688_3012 }, { name: '其他接警、报警设备及系统', icon: iconC1688_1041279 }, { name: '电话报警设备', icon: iconC1688_1033936 }
  ],
  '门禁考勤器材及系统': [
    { name: '闭门器、开门器', icon: iconC1688_1033178 }, { name: '门禁读卡器', icon: iconC1688_1033180 }, { name: '门禁控制器', icon: iconC1688_1033177 }, { name: '门禁机', icon: iconC1688_1033179 }, { name: '其他门禁考勤器材及系统', icon: iconC1688_1033174 }, { name: '一卡通管理系统', icon: iconC1688_1033176 }, { name: '门禁考勤系统', icon: iconC1688_1033175 }, { name: '电子巡更系统', icon: iconC1688_3014 }
  ],
  '气体检测仪': [
    { name: '一氧化碳检测仪', icon: iconC1688_1036246 }, { name: '其他气体分析仪', icon: iconC1688_1036234 }, { name: '酒精检测仪', icon: iconC1688_1036236 }, { name: '可燃性气体检测仪', icon: iconC1688_1036247 }, { name: '氧气检测仪', icon: iconC1688_1036248 }, { name: '二氧化碳检测仪', icon: iconC1688_1036235 }, { name: '硫化氢检测仪', icon: iconC1688_1036245 }, { name: '氢气检测仪', icon: iconC1688_1036240 }, { name: '一氧化氮检测仪', icon: iconC1688_1036243 }, { name: '二氧化氮检测仪', icon: iconC1688_1036244 }, { name: '氯气检测仪', icon: iconC1688_1036241 }, { name: '二氧化硫检测仪', icon: iconC1688_1036242 }, { name: '氯化氢检测仪', icon: iconC1688_1036239 }
  ],
  '安全标识': [
    { name: '交通安全标识', icon: iconC1688_1033231 }, { name: '安全生产标识', icon: iconC1688_124152002 }, { name: '其他安全标识', icon: iconC1688_124154002 }, { name: '消防安全标识', icon: iconC1688_1033218 }
  ],
  '安全检查设备': [
    { name: '反偷拍、反窃听器材', icon: iconC1688_1033233 }, { name: '安检探测器', icon: iconC1688_1033234 }, { name: '金属探测器', icon: iconC1688_202184201 }, { name: '其他安全检查设备', icon: iconC1688_1033232 }, { name: '安检门', icon: iconC1688_1033235 }, { name: '身份证识别仪', icon: iconC1688_1036659 }
  ],
  '面部防护': [
    { name: '防护面罩', icon: iconC1688_124000012 }, { name: '其他面部防护', icon: iconC1688_1033214 }, { name: '防护面屏', icon: iconC1688_124014013 }, { name: '电焊面罩', icon: iconC1688_202184001 }
  ],
  '眼部防护': [
    { name: '防冲击眼镜', icon: iconC1688_124150003 }, { name: '防光辐射眼镜', icon: iconC1688_124154006 }, { name: '防护眼罩', icon: iconC1688_124154007 }, { name: '其他眼部防护', icon: iconC1688_1033216 }, { name: '综合防护眼镜', icon: iconC1688_125744002 }, { name: '防尘眼镜', icon: iconC1688_124162003 }, { name: '防紫外线眼镜', icon: iconC1688_124152007 }, { name: '防雾眼镜', icon: iconC1688_124162002 }, { name: '医用护目镜', icon: iconC1688_201577117 }, { name: '防化学眼镜', icon: iconC1688_124152006 }
  ],
  '交通控制管理设备': [
    { name: '交通警示灯', icon: iconC1688_1033230 }, { name: '交通指挥设备', icon: iconC1688_1033228 }, { name: '交通信号系统', icon: iconC1688_1041403 }, { name: '信号控制器', icon: iconC1688_1041283 }, { name: '其他交通控制管理设备', icon: iconC1688_1041284 }
  ],
  '防身护具': [
    { name: '防身护具', icon: iconC1688_3003 }
  ],
  '防爆器材': [
    { name: '其他防爆器材', icon: iconC1688_3005 }, { name: '防爆箱', icon: iconC1688_201379817 }, { name: '防刺背心', icon: iconC1688_201371825 }, { name: '防爆柜', icon: iconC1688_201377317 }, { name: '防爆门', icon: iconC1688_201374123 }, { name: '防爆盾牌', icon: iconC1688_201375018 }, { name: '防爆罐', icon: iconC1688_201381514 }, { name: '防爆服', icon: iconC1688_201373021 }, { name: '防爆头盔', icon: iconC1688_201378117 }, { name: '防爆棍', icon: iconC1688_201380909 }, { name: '防爆钢叉', icon: iconC1688_201384222 }, { name: '防爆毯', icon: iconC1688_201375623 }
  ],
  '室内安全检测': [
    { name: '射线检测仪器', icon: iconC1688_1036220 }, { name: '甲醛检测仪器', icon: iconC1688_1036219 }, { name: '消毒机', icon: iconC1688_1036223 }, { name: 'VOC检测仪器', icon: iconC1688_1036221 }, { name: '其他室内环保检测仪器', icon: iconC1688_1036216 }, { name: '氨气检测仪', icon: iconC1688_1036217 }
  ],
  '防雷电设备': [
    { name: '其他防雷电设备', icon: iconC1688_1041383 }, { name: '防雷器', icon: iconC1688_1041381 }, { name: '防雷箱', icon: iconC1688_1041379 }
  ],
  '监控传输设备': [
    { name: '其他传输设备', icon: iconC1688_1041271 }, { name: '无线传输系统', icon: iconC1688_1041270 }, { name: '光端机', icon: iconC1688_1033204 }
  ],
  '其他安全防护设备': [
    { name: '其他安全防护设备', icon: iconC1688_3016 }
  ],
  '洗眼器': [
    { name: '洗眼器', icon: iconC1688_1036658 }
  ],
  '智能交通': [
    { name: '交通收费设备', icon: iconC1688_1041394 }, { name: '其他智能交通设备', icon: iconC1688_1041395 }
  ],
  '工业加湿器': [
    { name: '工业加湿器', icon: iconC1688_1461 }
  ],
  '信息安全产品': [
    { name: '其他信息安全产品', icon: iconC1688_1041374 }
  ],
  '其他作业保护': [
    { name: '其他作业保护', icon: iconC1688_1033206 }
  ],
  '生物识别技术设备': [
    { name: '人脸识别设备', icon: iconC1688_1041386 }, { name: '指纹识别仪', icon: iconC1688_1033181 }, { name: '痕迹（签字）记录装置', icon: iconC1688_1041387 }, { name: '其他生物识别技术设备', icon: iconC1688_1041388 }
  ],
  '软梯、逃生梯': [
    { name: '软梯、逃生梯', icon: iconC1688_1033207 }
  ],
  '监控记录设备': [
    { name: '其他记录设备', icon: iconC1688_1041278 }, { name: '硬盘录像机', icon: iconC1688_1041273 }, { name: '拾音器', icon: iconC1688_1041275 }, { name: '板卡', icon: '📦' }
  ],
  '交通检测设备': [
    { name: '车辆检测仪', icon: iconC1688_1041397 }, { name: '其他交通检测设备', icon: iconC1688_1041400 }, { name: '称重仪', icon: iconC1688_1041398 }
  ],
  '安全防护产品项目合作': [
    { name: '安全防护产品项目合作', icon: iconC1688_10541 }
  ],
  '库存、二手安防产品': [
    { name: '库存安防产品', icon: iconC1688_10114 }
  ],
  '光伏产品及核心组件': [
    { name: '太阳能控制器', icon: iconC1688_127770004 }, { name: '光伏组件', icon: iconC1688_1042667 }, { name: '太阳能逆控一体机', icon: iconC1688_202014901 }, { name: '其他光伏产品', icon: iconC1688_202061109 }, { name: '光伏逆变器', icon: iconC1688_202011905 }, { name: '太阳能逆变器', icon: iconC1688_202052815 }, { name: '太阳能胶滴板', icon: iconC1688_202014802 }
  ],
  '储能系统': [
    { name: '家庭储能电池', icon: iconC1688_202056913 }, { name: '光伏储能系统', icon: iconC1688_202058904 }, { name: '工商业储能电池', icon: iconC1688_202060019 }, { name: '电力转换系统（PCS)', icon: iconC1688_202053812 }
  ],
  '光伏零配件': [
    { name: '光伏支架', icon: iconC1688_125754003 }, { name: '光伏汇流箱', icon: iconC1688_127740007 }, { name: '其他光伏零部件', icon: iconC1688_202058808 }, { name: '光伏夹具', icon: iconC1688_202055905 }, { name: '防雷接地', icon: iconC1688_202059213 }, { name: '光伏地桩', icon: iconC1688_202055210 }, { name: '光伏并网箱/柜', icon: iconC1688_202064009 }, { name: '光伏螺栓', icon: iconC1688_202053915 }, { name: '光伏电缆', icon: iconC1688_202014602 }
  ],
  '太阳能应用': [
    { name: '太阳能折叠包', icon: iconC1688_202061608 }, { name: '太阳能监控', icon: iconC1688_202062209 }, { name: '太阳能工业应用', icon: iconC1688_202051808 }, { name: '太阳能水泵', icon: iconC1688_202028118 }, { name: '光伏折叠包', icon: iconC1688_202063705 }, { name: '太阳能农业应用', icon: iconC1688_202057614 }, { name: '太阳能市政/物业应用', icon: iconC1688_202051613 }, { name: '太阳能定位器', icon: iconC1688_202054308 }
  ],
  '太阳能发电系统': [
    { name: '太阳能发电机组', icon: iconC1688_1032359 }, { name: '其他太阳能发电系统', icon: iconC1688_202001802 }, { name: '光伏电站', icon: iconC1688_202052004 }
  ],
  '风电产品': [
    { name: '风力发电机', icon: iconC1688_202059812 }, { name: '风力发电机组', icon: iconC1688_1032361 }, { name: '风力发电机控制器', icon: iconC1688_202063012 }, { name: '风力发电机配件', icon: iconC1688_202056509 }, { name: '风能设备', icon: iconC1688_1004 }, { name: '风力发电系统', icon: iconC1688_202055611 }, { name: '其他风电产品', icon: iconC1688_202059214 }
  ],
  '太阳能设备': [
    { name: '其他太阳能设备', icon: iconC1688_1033689 }, { name: '太阳灶', icon: iconC1688_1033690 }
  ],
  '光伏组件原材料': [
    { name: '光伏电池片', icon: iconC1688_1032304 }, { name: '太阳能电池片', icon: iconC1688_202053614 }, { name: '光伏边框', icon: iconC1688_202054814 }, { name: '光伏接线盒', icon: iconC1688_202057207 }, { name: '光伏焊带', icon: iconC1688_202055812 }, { name: '光伏组件层压件', icon: iconC1688_202059709 }
  ],
  '水力能源': [
    { name: '水力发电机组', icon: iconC1688_1032360 }, { name: '其他水力能源产品', icon: iconC1688_202051308 }, { name: '水泵发电机', icon: iconC1688_202054111 }, { name: '波浪发电机', icon: iconC1688_202064010 }
  ],
  '光伏配套设备': [
    { name: '面板清洗机', icon: iconC1688_202060913 }, { name: '其他光伏相关设备', icon: iconC1688_202051612 }, { name: '光伏检查和维修设备', icon: iconC1688_202055211 }
  ],
  '氢能源': [
    { name: '其他氢能源产品', icon: iconC1688_202059215 }, { name: '氢气发生器', icon: iconC1688_202062808 }
  ]
}

export type CatalogTree = { categories: { name: string; children: string[] }[]; tertiary: Record<string, { name: string; icon: string }[]> }

// 数据新增类目的三级兜底图标（静态表未登记时 flyout 仍需可渲染图标）
const DEFAULT_TERTIARY_ICON = iconOtherInterior

/**
 * 目录树名称唯一来源：基线静态登记表；库外/已下线一级类目不再生成数据派生节点，统一收敛到末位「待分目录」。
 * 货盘仓库与我的货盘两页必须同读本函数结果（我的货盘侧传入的也是总货盘商品），
 * 保证任一侧类目名称变化时两页目录面板同步呈现；顺序=基线登记序，「待分目录」恒为末位。
 */
export function buildCatalogTree(sources: readonly { category?: string; subcategory?: string; tertiaryCategory?: string }[]): CatalogTree {
  const categories = MOCK_CATEGORIES.map(group => ({ name: group.name, children: [...group.children] }))
  const tertiary: Record<string, { name: string; icon: string }[]> = {}
  for (const [sub, options] of Object.entries(MOCK_TERTIARY_CATALOG)) tertiary[sub] = options.map(option => ({ ...option }))
  for (const source of sources) {
    const category = canonicalCatalogCategory(source.category)
    if (!isCatalogBaselineCategory(category)) continue
    const group = categories.find(entry => entry.name === category)
    if (!group) continue
    const subcategory = (source.subcategory || '').trim()
    if (category === '居家日用品' && REMOVED_HOME_SUBCATEGORIES.has(subcategory)) continue
    if (subcategory && !group.children.includes(subcategory)) group.children.push(subcategory)
    const tertiaryCategory = (source.tertiaryCategory || '').trim()
    if (subcategory && tertiaryCategory) {
      const options = tertiary[subcategory] || (tertiary[subcategory] = [])
      if (!options.some(option => option.name === tertiaryCategory)) options.push({ name: tertiaryCategory, icon: DEFAULT_TERTIARY_ICON })
    }
  }
  categories.push({ name: PENDING_CATEGORY, children: [] })
  return { categories, tertiary }
}

/** 目录筛选：selected='ALL' 全部；selected='待分目录' 命中全部收敛为待分目录的商品；其余按一级（收敛后）/二级/三级名匹配 */
export function matchCatalogFilter(item: { category?: string; subcategory?: string; tertiaryCategory?: string }, selected: string): boolean {
  if (selected === 'ALL') return true
  if (selected === PENDING_CATEGORY) return resolveCatalogCategory(item.category) === PENDING_CATEGORY
  return canonicalCatalogCategory(item.category) === selected || item.subcategory === selected || item.tertiaryCategory === selected
}

export function countCatalogCategory(items: readonly { category?: string }[], name: string): number {
  return name === PENDING_CATEGORY
    ? items.filter(item => resolveCatalogCategory(item.category) === PENDING_CATEGORY).length
    : items.filter(item => canonicalCatalogCategory(item.category) === name).length
}

export function countCatalogSubcategory(items: readonly { category?: string; subcategory?: string }[], category: string, sub: string): number {
  return items.filter(item => canonicalCatalogCategory(item.category) === category && (item.subcategory || '') === sub).length
}
