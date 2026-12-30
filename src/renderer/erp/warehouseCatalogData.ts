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
